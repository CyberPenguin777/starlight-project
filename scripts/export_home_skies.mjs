#!/usr/bin/env node
/**
 * Precomputa los datos unificados 3D (esfera completa de 360°) para el Acto 2
 * de la página principal (`/`): estrellas reales de Hipparcos (`Vmag <= 5.2`),
 * constelaciones IAU en coordenadas celestes compatibles con Three.js
 * (`v_sky = [x_icrs, z_icrs, -y_icrs]`) y cuaterniones exactos por parada.
 *
 * Salida: `sky_web/src/data/home_skies.json`
 */

import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const DATA_DIR = path.join(ROOT, "sky_web", "src", "data");

const require = createRequire(import.meta.url);
const THREE = require(path.join(ROOT, "sky_web", "node_modules", "three"));
const Astronomy = require(path.join(ROOT, "sky_web", "node_modules", "astronomy-engine"));

const hipparcos = JSON.parse(fs.readFileSync(path.join(DATA_DIR, "hipparcos.json"), "utf8"));
const constellations = JSON.parse(fs.readFileSync(path.join(DATA_DIR, "constellations.json"), "utf8"));

const DEG = Math.PI / 180;

const FEATURED_NAMES_ES = {
  Ori: "Orión",
  Tau: "Tauro",
  CMa: "Can Mayor",
  Sco: "Escorpio",
  Sgr: "Sagitario",
  UMi: "Osa Menor",
  Cas: "Casiopea",
};

const STOPS = [
  {
    id: "merida",
    place: "Mérida, Yucatán",
    lat: 20.967,
    lon: -89.593,
    utcIso: "2026-12-21T05:30:00Z", // Invierno en Mérida (2026-12-20 23:30 local)
    lookDesktop: { azDeg: 188, altDeg: 60, yawDeg: -21, pitchDeg: 5 },
    lookMobile: { azDeg: 186, altDeg: 58, yawDeg: 0, pitchDeg: -4 },
    featured: ["Ori", "Tau", "CMa"],
    hideLabels: ["CMa"],
    featuredStarHips: [{ hip: 32349, name: "Sirio" }],
    milkyWayBrightness: 0.65,
  },
  {
    id: "atacama",
    place: "Atacama, Chile",
    lat: -23.0234,
    lon: -67.7538,
    utcIso: "2026-07-16T02:30:00Z", // Invierno austral (2026-07-15 22:30 local)
    lookDesktop: { azDeg: 168, altDeg: 66, yawDeg: -24, pitchDeg: 5 },
    lookMobile: { azDeg: 170, altDeg: 60, yawDeg: 0, pitchDeg: -4 },
    featured: ["Sco", "Sgr"],
    hideLabels: [],
    featuredStarHips: [],
    milkyWayBrightness: 0.96,
  },
  {
    id: "tromso",
    place: "Tromsø, Noruega",
    lat: 69.6492,
    lon: 18.9553,
    utcIso: "2026-01-20T21:00:00Z", // Invierno ártico (2026-01-20 22:00 local)
    lookDesktop: { azDeg: 332, altDeg: 54, yawDeg: -22, pitchDeg: 4 },
    lookMobile: { azDeg: 332, altDeg: 52, yawDeg: 0, pitchDeg: -4 },
    featured: ["UMi", "Cas"],
    hideLabels: [],
    featuredStarHips: [{ hip: 11767, name: "Polaris" }],
    milkyWayBrightness: 0.56,
  },
];

function roundTo(v, decimals) {
  const f = 10 ** decimals;
  return Math.round(v * f) / f;
}

/** Convierte dirección unitaria ICRS `(x, y, z)` al marco celeste Three.js `(x, z, -y)`. */
function icrsToSkyVec(x, y, z) {
  return [x, z, -y];
}

function colorBucketFromBv(bv) {
  if (bv < 0.0) return 0;
  if (bv < 0.45) return 1;
  if (bv < 0.95) return 2;
  return 3;
}

/**
 * Construye el cuaternión que rota el grupo celeste 3D (con vértices `icrsToSkyVec`)
 * para mirar exactamente hacia `(lookAzDeg, lookAltDeg)` en el horizonte local
 * del observador, con el cenit apuntando hacia arriba (`+Y`).
 */
function buildSkyQuat(lat, lon, utcIso, lookAzDeg, lookAltDeg) {
  const time = Astronomy.MakeTime(new Date(utcIso));
  const obs = new Astronomy.Observer(lat, lon, 0);
  const { rot } = Astronomy.Rotation_EQJ_HOR(time, obs);

  const mNeu = [
    [rot[0][0], rot[1][0], rot[2][0]],
    [-rot[0][1], -rot[1][1], -rot[2][1]],
    [rot[0][2], rot[1][2], rot[2][2]],
  ];

  const az = lookAzDeg * DEG;
  const alt = lookAltDeg * DEG;
  const fwd = new THREE.Vector3(
    Math.cos(alt) * Math.cos(az),
    Math.cos(alt) * Math.sin(az),
    Math.sin(alt)
  ).normalize();
  const zenith = new THREE.Vector3(0, 0, 1);
  const right = new THREE.Vector3().crossVectors(zenith, fwd).normalize();
  const up = new THREE.Vector3().crossVectors(fwd, right).normalize();

  const rCamNeu = [
    [right.x, right.y, right.z],
    [up.x, up.y, up.z],
    [-fwd.x, -fwd.y, -fwd.z],
  ];

  const mul3 = (A, B) =>
    A.map((row) => [0, 1, 2].map((j) => row[0] * B[0][j] + row[1] * B[1][j] + row[2] * B[2][j]));

  // v_icrs = P * v_sky donde P = [[1,0,0],[0,0,-1],[0,1,0]]
  const P = [
    [1, 0, 0],
    [0, 0, -1],
    [0, 1, 0],
  ];
  const R = mul3(mul3(rCamNeu, mNeu), P);
  const m4 = new THREE.Matrix4().set(
    R[0][0], R[0][1], R[0][2], 0,
    R[1][0], R[1][1], R[1][2], 0,
    R[2][0], R[2][1], R[2][2], 0,
    0, 0, 0, 1
  );
  return new THREE.Quaternion().setFromRotationMatrix(m4).normalize();
}

/** Aplica desplazamiento angular en espacio de cámara para alinear el cielo sobre la Tierra. */
function buildSkyQuatOffset(lat, lon, utcIso, look) {
  const qBase = buildSkyQuat(lat, lon, utcIso, look.azDeg, look.altDeg);
  const qOff = new THREE.Quaternion().setFromEuler(
    new THREE.Euler(look.pitchDeg * DEG, look.yawDeg * DEG, 0, "YXZ")
  );
  return qOff.multiply(qBase).normalize();
}

// 1. Estrellas reales (Vmag <= 5.2) en formato compacto por columnas
const stars = { x: [], y: [], z: [], mag: [], c: [] };
const starByHip = new Map();

for (let i = 0; i < hipparcos.hip.length; i++) {
  const hip = hipparcos.hip[i];
  const mag = hipparcos.mag[i];
  const [sx, sy, sz] = icrsToSkyVec(hipparcos.x[i], hipparcos.y[i], hipparcos.z[i]);
  starByHip.set(hip, [roundTo(sx, 4), roundTo(sy, 4), roundTo(sz, 4)]);

  if (mag > 5.2) continue;
  stars.x.push(roundTo(sx, 3));
  stars.y.push(roundTo(sy, 3));
  stars.z.push(roundTo(sz, 3));
  stars.mag.push(roundTo(mag, 2));
  stars.c.push(colorBucketFromBv(hipparcos.bv[i]));
}

// 2. Vértices IAU (893) y pares ambientales completos
const constellationVerts = [];
for (let i = 0; i < constellations.vx.length; i++) {
  const [sx, sy, sz] = icrsToSkyVec(
    constellations.vx[i],
    constellations.vy[i],
    constellations.vz[i]
  );
  constellationVerts.push(roundTo(sx, 3), roundTo(sy, 3), roundTo(sz, 3));
}

const ambientPairs = [];
const pairsByConstellation = new Map();
for (const rec of constellations.records) {
  const pairs = [];
  for (const [start, end] of rec.segments) {
    for (let idx = start; idx + 1 < end; idx++) {
      pairs.push(idx, idx + 1);
      ambientPairs.push(idx, idx + 1);
    }
  }
  pairsByConstellation.set(rec.id, pairs);
}

// 3. Proyección de verificación en escritorio (1440x900, fov=82°) y móvil (390x844, fov=110°)
const camDesktop = new THREE.PerspectiveCamera(82, 1440 / 900, 0.1, 200);
camDesktop.position.set(0, 0, 0);
camDesktop.updateMatrixWorld();

const camMobile = new THREE.PerspectiveCamera(110, 390 / 844, 0.1, 200);
camMobile.position.set(0, 0, 0);
camMobile.updateMatrixWorld();

function formatScreenPct(dirVec, quat, cam) {
  const v = new THREE.Vector3(dirVec[0], dirVec[1], dirVec[2])
    .multiplyScalar(45)
    .applyQuaternion(quat)
    .project(cam);
  if (v.z > 1) return "(behind)";
  return `(${((v.x * 0.5 + 0.5) * 100).toFixed(0)}%, ${((0.5 - v.y * 0.5) * 100).toFixed(0)}%)`;
}

// 4. Construir las 3 paradas
const stops = STOPS.map((stop) => {
  const qD = buildSkyQuatOffset(stop.lat, stop.lon, stop.utcIso, stop.lookDesktop);
  const qM = buildSkyQuatOffset(stop.lat, stop.lon, stop.utcIso, stop.lookMobile);
  const hiddenSet = new Set(stop.hideLabels || []);

  const featuredConstellations = stop.featured.map((id) => {
    const rec = constellations.records.find((r) => r.id === id);
    const ci = rec.centroidIndex;
    const [lx, ly, lz] = icrsToSkyVec(
      constellations.cx[ci],
      constellations.cy[ci],
      constellations.cz[ci]
    );
    return {
      id,
      nameEs: FEATURED_NAMES_ES[id] || rec.name,
      showLabel: !hiddenSet.has(id),
      labelDir: [roundTo(lx, 4), roundTo(ly, 4), roundTo(lz, 4)],
      pairs: pairsByConstellation.get(id) || [],
    };
  });

  const featuredStars = stop.featuredStarHips
    .map((fs) => {
      const dir = starByHip.get(fs.hip);
      return dir ? { name: fs.name, dir } : null;
    })
    .filter(Boolean);

  console.log(`\n=== ${stop.place} ===`);
  for (const fc of featuredConstellations) {
    const flag = fc.showLabel ? "" : " [sin etiqueta]";
    console.log(
      `  ${fc.id.padEnd(4)} (${fc.nameEs.padEnd(10)})${flag} Desktop=${formatScreenPct(fc.labelDir, qD, camDesktop)} | Mobile=${formatScreenPct(fc.labelDir, qM, camMobile)}`
    );
  }
  for (const fs of featuredStars) {
    console.log(
      `  * ${fs.name.padEnd(12)} Desktop=${formatScreenPct(fs.dir, qD, camDesktop)} | Mobile=${formatScreenPct(fs.dir, qM, camMobile)}`
    );
  }

  return {
    id: stop.id,
    place: stop.place,
    milkyWayBrightness: stop.milkyWayBrightness,
    skyQuatDesktop: qD.toArray().map((n) => roundTo(n, 6)),
    skyQuatMobile: qM.toArray().map((n) => roundTo(n, 6)),
    featuredConstellations,
    featuredStars,
  };
});

const outPath = path.join(DATA_DIR, "home_skies.json");
const payload = JSON.stringify({
  stars,
  constellationVerts,
  ambientPairs,
  stops,
});
fs.writeFileSync(outPath, payload, "utf8");
console.log(
  `\nEscrito ${path.relative(ROOT, outPath)} (${(Buffer.byteLength(payload, "utf8") / 1024).toFixed(1)} KB, ${stars.x.length} estrellas, ${ambientPairs.length / 2} segmentos IAU)`
);
