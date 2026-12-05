import * as THREE from "three";
import homeSkiesRaw from "@/data/home_skies.json";

export interface HomeSkyFeaturedConstellation {
  id: string;
  nameEs: string;
  showLabel?: boolean;
  labelDir: [number, number, number];
  pairs: number[];
}

export interface HomeSkyFeaturedStar {
  name: string;
  dir: [number, number, number];
}

export interface HomeSkyStop {
  id: string;
  place: string;
  milkyWayBrightness: number;
  skyQuatDesktop: [number, number, number, number];
  skyQuatMobile: [number, number, number, number];
  featuredConstellations: HomeSkyFeaturedConstellation[];
  featuredStars: HomeSkyFeaturedStar[];
}

interface HomeSkiesDataset {
  stars: {
    x: number[];
    y: number[];
    z: number[];
    mag: number[];
    c: number[];
  };
  constellationVerts: number[];
  ambientPairs: number[];
  stops: HomeSkyStop[];
}

export const HOME_SKIES_DATA = homeSkiesRaw as HomeSkiesDataset;

export interface SkyLabelTarget {
  key: string;
  stopIndex: number;
  text: string;
  isStar: boolean;
  dir: THREE.Vector3;
}

export interface EarthTourSkyRig {
  skyScene: THREE.Scene;
  skyGroup: THREE.Group;
  galacticBandMat: THREE.ShaderMaterial;
  stopLineMats: THREE.LineBasicMaterial[];
  stopStarMats: THREE.ShaderMaterial[];
  starMat: THREE.ShaderMaterial;
  stopQuatsDesktop: THREE.Quaternion[];
  stopQuatsMobile: THREE.Quaternion[];
  stopBrightness: number[];
  labels: SkyLabelTarget[];
  dispose: () => void;
}

const STAR_PALETTE = [
  new THREE.Color(0xcfe4ff), // Azul blanco (O/B/A)
  new THREE.Color(0xf4f6fb), // Blanco puro (F)
  new THREE.Color(0xfff1d4), // Blanco cálido (G/K)
  new THREE.Color(0xf3c777), // Dorado cálido (M)
];

function buildSegmentsGeometry(
  vertsFlat: number[],
  pairs: number[],
  radius: number
): THREE.BufferGeometry {
  const positions = new Float32Array(pairs.length * 3);
  for (let i = 0; i < pairs.length; i++) {
    const vIdx = pairs[i] * 3;
    positions[i * 3] = vertsFlat[vIdx] * radius;
    positions[i * 3 + 1] = vertsFlat[vIdx + 1] * radius;
    positions[i * 3 + 2] = vertsFlat[vIdx + 2] * radius;
  }
  const geom = new THREE.BufferGeometry();
  geom.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  return geom;
}

/**
 * Construye la bóveda celeste completa de 360° (Vía Láctea NASA, estrellas reales
 * de Hipparcos y constelaciones IAU) en coordenadas Three.js listas para rotarse.
 */
export function createEarthTourSkyRig(pixelRatio: number): EarthTourSkyRig {
  const skyScene = new THREE.Scene();
  const skyGroup = new THREE.Group();
  skyScene.add(skyGroup);

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  // 1. Resplandor galáctico suave procedural (sin estrellas duplicadas ni pixelación)
  const mwGeom = new THREE.SphereGeometry(48, 48, 24);
  const initB = HOME_SKIES_DATA.stops[0]?.milkyWayBrightness ?? 0.65;
  const galacticBandMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.BackSide,
    uniforms: {
      uIntensity: { value: initB },
      uGalNorth: { value: new THREE.Vector3(-0.8677, 0.456, 0.1981).normalize() },
      uGalCenter: { value: new THREE.Vector3(-0.0549, -0.4838, 0.8734).normalize() },
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uIntensity;
      uniform vec3 uGalNorth;
      uniform vec3 uGalCenter;
      varying vec3 vDir;
      void main() {
        vec3 d = normalize(vDir);
        float b = dot(d, uGalNorth);
        float centerFactor = 0.5 + 0.5 * dot(d, uGalCenter);
        float band = exp(-b * b * (24.0 - 10.0 * centerFactor));
        float core = pow(max(0.0, dot(d, uGalCenter)), 3.0) * exp(-b * b * 14.0);
        float glow = (band * 0.12 + core * 0.16) * uIntensity;
        vec3 col = mix(vec3(0.11, 0.16, 0.30), vec3(0.28, 0.34, 0.52), core * 2.2);
        gl_FragColor = vec4(col, glow);
      }
    `,
  });
  skyGroup.add(new THREE.Mesh(mwGeom, galacticBandMat));
  geometries.push(mwGeom);
  materials.push(galacticBandMat);

  // 2. Puntos estelares Hipparcos reales (Vmag <= 5.2)
  const { x, y, z, mag, c } = HOME_SKIES_DATA.stars;
  const nStars = x.length;
  const starPos = new Float32Array(nStars * 3);
  const starSize = new Float32Array(nStars);
  const starColor = new Float32Array(nStars * 3);
  const starAlpha = new Float32Array(nStars);

  for (let i = 0; i < nStars; i++) {
    starPos[i * 3] = x[i] * 46;
    starPos[i * 3 + 1] = y[i] * 46;
    starPos[i * 3 + 2] = z[i] * 46;

    const m = Math.max(-1.5, Math.min(5.2, mag[i]));
    starSize[i] = Math.max(2.0, Math.min(8.2, 5.2 - m * 0.68));
    starAlpha[i] = Math.max(0.28, Math.min(1.0, 1.06 - m * 0.135));

    const col = STAR_PALETTE[c[i]] || STAR_PALETTE[1];
    starColor[i * 3] = col.r;
    starColor[i * 3 + 1] = col.g;
    starColor[i * 3 + 2] = col.b;
  }

  const starGeom = new THREE.BufferGeometry();
  starGeom.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
  starGeom.setAttribute("aSize", new THREE.BufferAttribute(starSize, 1));
  starGeom.setAttribute("aColor", new THREE.BufferAttribute(starColor, 3));
  starGeom.setAttribute("aAlpha", new THREE.BufferAttribute(starAlpha, 1));

  const starMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uPixelRatio: { value: pixelRatio },
    },
    vertexShader: `
      attribute float aSize;
      attribute vec3 aColor;
      attribute float aAlpha;
      uniform float uPixelRatio;
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        vColor = aColor;
        vAlpha = aAlpha;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = aSize * uPixelRatio;
      }
    `,
    fragmentShader: `
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        vec2 d = gl_PointCoord - vec2(0.5);
        float r = length(d) * 2.0;
        if (r > 1.0) discard;
        float core = exp(-r * r * 5.2);
        float halo = pow(max(0.0, 1.0 - r), 2.4) * 0.45;
        gl_FragColor = vec4(vColor, (core + halo) * vAlpha);
      }
    `,
  });
  skyGroup.add(new THREE.Points(starGeom, starMat));
  geometries.push(starGeom);
  materials.push(starMat);

  // 3. Constelaciones protagonistas (solo las mostradas en cada escena) y estrellas señaladas
  const stopLineMats: THREE.LineBasicMaterial[] = [];
  const stopStarMats: THREE.ShaderMaterial[] = [];
  const stopQuatsDesktop: THREE.Quaternion[] = [];
  const stopQuatsMobile: THREE.Quaternion[] = [];
  const stopBrightness: number[] = [];
  const labels: SkyLabelTarget[] = [];

  HOME_SKIES_DATA.stops.forEach((stop, stopIndex) => {
    stopQuatsDesktop.push(new THREE.Quaternion(...stop.skyQuatDesktop));
    stopQuatsMobile.push(new THREE.Quaternion(...stop.skyQuatMobile));
    stopBrightness.push(stop.milkyWayBrightness);

    const featPairs: number[] = [];
    for (const fc of stop.featuredConstellations) {
      featPairs.push(...fc.pairs);
      if (fc.showLabel !== false) {
        labels.push({
          key: `${stop.id}-${fc.id}`,
          stopIndex,
          text: fc.nameEs,
          isStar: false,
          dir: new THREE.Vector3(...fc.labelDir).normalize(),
        });
      }
    }

    const featGeom = buildSegmentsGeometry(HOME_SKIES_DATA.constellationVerts, featPairs, 45.2);
    const featMat = new THREE.LineBasicMaterial({
      color: 0xe8c167,
      transparent: true,
      opacity: stopIndex === 0 ? 0.72 : 0,
      depthWrite: false,
    });
    skyGroup.add(new THREE.LineSegments(featGeom, featMat));
    geometries.push(featGeom);
    materials.push(featMat);
    stopLineMats.push(featMat);

    // Destello cian sutil para Sirio y Polaris
    const starHighlightPos = new Float32Array(Math.max(1, stop.featuredStars.length) * 3);
    stop.featuredStars.forEach((fs, idx) => {
      starHighlightPos[idx * 3] = fs.dir[0] * 45.0;
      starHighlightPos[idx * 3 + 1] = fs.dir[1] * 45.0;
      starHighlightPos[idx * 3 + 2] = fs.dir[2] * 45.0;
      labels.push({
        key: `${stop.id}-star-${idx}`,
        stopIndex,
        text: fs.name,
        isStar: true,
        dir: new THREE.Vector3(...fs.dir).normalize(),
      });
    });

    const hlGeom = new THREE.BufferGeometry();
    hlGeom.setAttribute("position", new THREE.BufferAttribute(starHighlightPos, 3));
    const hlMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uOpacity: { value: stop.featuredStars.length > 0 && stopIndex === 0 ? 0.92 : 0.0 },
        uPixelRatio: { value: pixelRatio },
      },
      vertexShader: `
        uniform float uPixelRatio;
        void main() {
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = 15.0 * uPixelRatio;
        }
      `,
      fragmentShader: `
        uniform float uOpacity;
        void main() {
          vec2 d = gl_PointCoord - vec2(0.5);
          float r = length(d) * 2.0;
          if (r > 1.0) discard;
          float crossGlow = exp(-abs(d.x) * 18.0) * exp(-abs(d.y) * 5.0)
                          + exp(-abs(d.y) * 18.0) * exp(-abs(d.x) * 5.0);
          float core = exp(-r * r * 12.0);
          float alpha = clamp(core + crossGlow * 0.55, 0.0, 1.0) * uOpacity;
          gl_FragColor = vec4(0.494, 0.910, 0.980, alpha);
        }
      `,
    });
    if (stop.featuredStars.length > 0) {
      skyGroup.add(new THREE.Points(hlGeom, hlMat));
    }
    geometries.push(hlGeom);
    materials.push(hlMat);
    stopStarMats.push(hlMat);
  });

  return {
    skyScene,
    skyGroup,
    galacticBandMat,
    stopLineMats,
    stopStarMats,
    starMat,
    stopQuatsDesktop,
    stopQuatsMobile,
    stopBrightness,
    labels,
    dispose: () => {
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
    },
  };
}
