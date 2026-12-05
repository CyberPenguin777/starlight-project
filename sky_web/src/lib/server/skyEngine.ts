/**
 * Motor astronómico nativo en TypeScript (sin dependencia de Python).
 *
 * Calcula la zona horaria por coordenadas (`tz-lookup`), posiciones planetarias
 * y fase lunar (`astronomy-engine`), y proyecta los catálogos Hipparcos, IAU y
 * curvas celestes mediante una matriz ortogonal 3x3 ICRS -> NEU.
 */

import * as Astronomy from "astronomy-engine";
import tzlookup from "tz-lookup";
import hipparcosRaw from "@/data/hipparcos.json";
import constellationsRaw from "@/data/constellations.json";
import curvesRaw from "@/data/celestial_curves.json";
import type {
  AltAzPoint,
  MoonPhaseSummary,
  SkyConstellation,
  SkyResponse,
  SkyStar,
  SolarSystemObject,
} from "@/lib/types";

interface HipparcosCatalog {
  hip: number[];
  mag: number[];
  bv: number[];
  x: number[];
  y: number[];
  z: number[];
  names: Record<string, string>;
}

interface ConstellationCatalog {
  vx: number[];
  vy: number[];
  vz: number[];
  cx: number[];
  cy: number[];
  cz: number[];
  records: {
    id: string;
    name: string;
    centroidIndex: number;
    segments: [number, number][];
  }[];
}

interface CurvesCatalog {
  ecliptic: { x: number[]; y: number[]; z: number[] };
  galactic: { x: number[]; y: number[]; z: number[] };
}

const hipparcos = hipparcosRaw as HipparcosCatalog;
const constellations = constellationsRaw as ConstellationCatalog;
const curves = curvesRaw as CurvesCatalog;

const MIN_YEAR = 1900;
const MAX_YEAR = 2150;
const AU_IN_KM = 149_597_870.7;
const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

const SOLAR_BODIES: { body: Astronomy.Body; name: string; nameEs: string; type: "sun" | "moon" | "planet" }[] = [
  { body: Astronomy.Body.Sun, name: "Sun", nameEs: "Sol", type: "sun" },
  { body: Astronomy.Body.Moon, name: "Moon", nameEs: "Luna", type: "moon" },
  { body: Astronomy.Body.Mercury, name: "Mercury", nameEs: "Mercurio", type: "planet" },
  { body: Astronomy.Body.Venus, name: "Venus", nameEs: "Venus", type: "planet" },
  { body: Astronomy.Body.Mars, name: "Mars", nameEs: "Marte", type: "planet" },
  { body: Astronomy.Body.Jupiter, name: "Jupiter", nameEs: "Júpiter", type: "planet" },
  { body: Astronomy.Body.Saturn, name: "Saturn", nameEs: "Saturno", type: "planet" },
  { body: Astronomy.Body.Uranus, name: "Uranus", nameEs: "Urano", type: "planet" },
  { body: Astronomy.Body.Neptune, name: "Neptune", nameEs: "Neptuno", type: "planet" },
];

export interface SkyComputeInput {
  lat: number;
  lon: number;
  datetime_utc?: string | null;
  local_datetime?: string | null;
  mag_limit?: number;
  include_below_horizon?: boolean;
  compact?: boolean;
}

export class SkyValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SkyValidationError";
  }
}

function roundTo(val: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round(val * factor) / factor;
}

function parseDateParts(raw: string): {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
  hasZone: boolean;
} {
  const trimmed = raw.trim();
  const hasZone = /([Zz]|[+-]\d{2}:?\d{2})$/.test(trimmed);
  if (hasZone) {
    const dt = new Date(trimmed);
    if (Number.isNaN(dt.getTime())) {
      throw new SkyValidationError("Formato de fecha y hora inválido.");
    }
    return {
      year: dt.getUTCFullYear(),
      month: dt.getUTCMonth() + 1,
      day: dt.getUTCDate(),
      hour: dt.getUTCHours(),
      minute: dt.getUTCMinutes(),
      second: dt.getUTCSeconds(),
      hasZone: true,
    };
  }

  const m = trimmed.match(
    /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?$/
  );
  if (!m) {
    throw new SkyValidationError("Formato de fecha y hora inválido. Usa YYYY-MM-DDTHH:MM.");
  }

  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  const hour = Number(m[4] ?? "0");
  const minute = Number(m[5] ?? "0");
  const second = Number(m[6] ?? "0");

  // Comprobar calendario válido (meses de 28-31 días)
  const check = new Date(Date.UTC(year, month - 1, day, hour, minute, second));
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() + 1 !== month ||
    check.getUTCDate() !== day ||
    hour > 23 ||
    minute > 59 ||
    second > 59
  ) {
    throw new SkyValidationError("La fecha o la hora indicadas no existen en el calendario.");
  }

  return { year, month, day, hour, minute, second, hasZone: false };
}

function getTzOffsetMs(utcMs: number, timeZone: string): number {
  const fmt = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });

  const parts = fmt.formatToParts(new Date(utcMs));
  const map: Record<string, number> = {};
  for (const p of parts) {
    if (p.type !== "literal") {
      map[p.type] = Number(p.value);
    }
  }
  const hour = map.hour === 24 ? 0 : map.hour;
  const localAsUtc = Date.UTC(
    map.year,
    map.month - 1,
    map.day,
    hour,
    map.minute,
    map.second
  );
  return localAsUtc - utcMs;
}

function resolveUtcAndTimezone(
  lat: number,
  lon: number,
  datetimeUtc?: string | null,
  localDatetime?: string | null
): { utcDate: Date; utcString: string; tzName: string } {
  let tzName = "UTC";
  try {
    tzName = tzlookup(lat, lon) || "UTC";
  } catch {
    tzName = "UTC";
  }

  const raw = localDatetime?.trim() || datetimeUtc?.trim() || "";
  if (!raw) {
    throw new SkyValidationError("Debes proporcionar 'local_datetime' o 'datetime_utc'.");
  }

  const parts = parseDateParts(raw);
  if (parts.year < MIN_YEAR || parts.year > MAX_YEAR) {
    throw new SkyValidationError(`El año debe estar entre ${MIN_YEAR} y ${MAX_YEAR}.`);
  }

  let utcDate: Date;
  if (parts.hasZone || (!localDatetime && datetimeUtc)) {
    utcDate = new Date(
      Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second)
    );
  } else {
    // Conversión de dos pasadas con Intl para respetar cambios de horario (DST) exactos
    const wallMs = Date.UTC(
      parts.year,
      parts.month - 1,
      parts.day,
      parts.hour,
      parts.minute,
      parts.second
    );
    const offset1 = getTzOffsetMs(wallMs, tzName);
    let candidate = wallMs - offset1;
    const offset2 = getTzOffsetMs(candidate, tzName);
    if (offset2 !== offset1) {
      candidate = wallMs - offset2;
    }
    utcDate = new Date(candidate);
  }

  const utcString = utcDate.toISOString().replace("T", " ").slice(0, 19);
  return { utcDate, utcString, tzName };
}

/**
 * Construye la matriz ortogonal 3x3 que transforma vectores unitarios J2000/ICRS
 * hacia el marco horizontal local Norte-Este-Cenit (NEU), sin refracción.
 */
function buildIcrsToNeuMatrix(time: Astronomy.AstroTime, observer: Astronomy.Observer): number[][] {
  // Rotation_EQJ_HOR usa base horizonte Norte-Oeste-Cenit; transponemos y negamos la fila Este (Y_NEU = -Y_HOR)
  const { rot } = Astronomy.Rotation_EQJ_HOR(time, observer);
  return [
    [rot[0][0], rot[1][0], rot[2][0]],
    [-rot[0][1], -rot[1][1], -rot[2][1]],
    [rot[0][2], rot[1][2], rot[2][2]],
  ];
}

function projectVector(
  x: number,
  y: number,
  z: number,
  r: number[][]
): { alt: number; az: number } {
  const nx = r[0][0] * x + r[0][1] * y + r[0][2] * z;
  const ny = r[1][0] * x + r[1][1] * y + r[1][2] * z;
  const nz = Math.max(-1, Math.min(1, r[2][0] * x + r[2][1] * y + r[2][2] * z));

  const alt = Math.asin(nz) * RAD_TO_DEG;
  const az = ((Math.atan2(ny, nx) * RAD_TO_DEG) % 360 + 360) % 360;
  return { alt, az };
}

function projectCurveSegments(
  xs: number[],
  ys: number[],
  zs: number[],
  rot: number[][]
): AltAzPoint[][] {
  const n = xs.length;
  const alts = new Array<number>(n);
  const azs = new Array<number>(n);
  const visible = new Array<boolean>(n);

  let anyVisible = false;
  let allVisible = true;
  let firstHidden = 0;

  for (let i = 0; i < n; i++) {
    const p = projectVector(xs[i], ys[i], zs[i], rot);
    alts[i] = roundTo(p.alt, 2);
    azs[i] = roundTo(p.az, 2);
    const vis = p.alt >= -1.0;
    visible[i] = vis;
    if (vis) {
      anyVisible = true;
    } else {
      if (allVisible) firstHidden = i;
      allVisible = false;
    }
  }

  if (!anyVisible) return [];
  if (allVisible) {
    const loop = alts.map((alt, i) => ({ alt, az: azs[i] }));
    loop.push(loop[0]);
    return [loop];
  }

  const segments: AltAzPoint[][] = [];
  let current: AltAzPoint[] = [];
  for (let offset = 0; offset < n; offset++) {
    const idx = (firstHidden + offset) % n;
    if (visible[idx]) {
      current.push({ alt: alts[idx], az: azs[idx] });
    } else if (current.length > 0) {
      if (current.length >= 2) segments.push(current);
      current = [];
    }
  }
  if (current.length >= 2) segments.push(current);
  return segments;
}

function moonPhaseNameEs(phaseAngleDeg: number): string {
  const angle = ((phaseAngleDeg % 360) + 360) % 360;
  if (angle < 22.5 || angle >= 337.5) return "Luna nueva";
  if (angle < 67.5) return "Luna creciente";
  if (angle < 112.5) return "Cuarto creciente";
  if (angle < 157.5) return "Gibosa creciente";
  if (angle < 202.5) return "Luna llena";
  if (angle < 247.5) return "Gibosa menguante";
  if (angle < 292.5) return "Cuarto menguante";
  return "Luna menguante";
}

export function computeSky(input: SkyComputeInput): SkyResponse {
  const { lat, lon } = input;
  const magLimit = input.mag_limit ?? 6.0;
  const includeBelowHorizon = Boolean(input.include_below_horizon);

  if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
    throw new SkyValidationError("La latitud debe estar entre -90 y 90.");
  }
  if (!Number.isFinite(lon) || lon < -180 || lon > 180) {
    throw new SkyValidationError("La longitud debe estar entre -180 y 180.");
  }
  if (!Number.isFinite(magLimit) || magLimit < 1.0 || magLimit > 6.5) {
    throw new SkyValidationError("El límite de magnitud debe estar entre 1.0 y 6.5.");
  }

  const { utcDate, utcString, tzName } = resolveUtcAndTimezone(
    lat,
    lon,
    input.datetime_utc,
    input.local_datetime
  );

  const time = Astronomy.MakeTime(utcDate);
  const observer = new Astronomy.Observer(lat, lon, 0);
  const rot = buildIcrsToNeuMatrix(time, observer);

  // 1. Estrellas Hipparcos ordenadas por magnitud
  const stars: SkyStar[] = [];
  const totalStars = hipparcos.mag.length;
  for (let i = 0; i < totalStars; i++) {
    const mag = hipparcos.mag[i];
    if (mag > magLimit) break;

    const proj = projectVector(hipparcos.x[i], hipparcos.y[i], hipparcos.z[i], rot);
    if (proj.alt <= 0) continue;

    const hipId = hipparcos.hip[i];
    const properName = hipparcos.names[String(hipId)];
    const starObj: SkyStar = {
      name: properName || `HIP ${hipId}`,
      type: "star",
      alt_deg: roundTo(proj.alt, 2),
      az_deg: roundTo(proj.az, 2),
      magnitude: mag,
      bv: hipparcos.bv[i],
    };
    if (properName) {
      starObj.proper_name = properName;
    }
    stars.push(starObj);
  }

  // 2. Constelaciones IAU
  const vCount = constellations.vx.length;
  const vAlts = new Array<number>(vCount);
  const vAzs = new Array<number>(vCount);
  for (let i = 0; i < vCount; i++) {
    const p = projectVector(constellations.vx[i], constellations.vy[i], constellations.vz[i], rot);
    vAlts[i] = roundTo(p.alt, 2);
    vAzs[i] = roundTo(p.az, 2);
  }

  const cCount = constellations.cx.length;
  const cAlts = new Array<number>(cCount);
  const cAzs = new Array<number>(cCount);
  for (let i = 0; i < cCount; i++) {
    const p = projectVector(constellations.cx[i], constellations.cy[i], constellations.cz[i], rot);
    cAlts[i] = roundTo(p.alt, 2);
    cAzs[i] = roundTo(p.az, 2);
  }

  const visibleConstellations: SkyConstellation[] = [];
  for (const rec of constellations.records) {
    const lines: AltAzPoint[][] = [];
    for (const [start, end] of rec.segments) {
      let hasVisible = false;
      for (let idx = start; idx < end; idx++) {
        if (vAlts[idx] > 0) {
          hasVisible = true;
          break;
        }
      }
      if (hasVisible) {
        const seg: AltAzPoint[] = [];
        for (let idx = start; idx < end; idx++) {
          seg.push({ alt: vAlts[idx], az: vAzs[idx] });
        }
        lines.push(seg);
      }
    }

    if (lines.length > 0) {
      const centAlt = cAlts[rec.centroidIndex];
      const centAz = cAzs[rec.centroidIndex];
      visibleConstellations.push({
        id: rec.id,
        name: rec.name,
        centroid: {
          alt: centAlt,
          az: centAz,
          visible: centAlt > 0,
        },
        lines,
      });
    }
  }

  // 3. Sistema solar (Sol, Luna con fase y planetas)
  const solarSystem: SolarSystemObject[] = [];
  let moonPhaseSummary: MoonPhaseSummary | undefined;

  for (const spec of SOLAR_BODIES) {
    const eq = Astronomy.Equator(spec.body, time, observer, true, true);
    const hor = Astronomy.Horizon(time, observer, eq.ra, eq.dec);
    const altDeg = roundTo(hor.altitude, 2);
    const azDeg = roundTo(hor.azimuth, 2);
    const isVisible = altDeg > 0;

    if (spec.type === "moon") {
      const phaseAngle = roundTo(Astronomy.MoonPhase(time), 1);
      const illum = Astronomy.Illumination(Astronomy.Body.Moon, time);
      const distanceKm = Math.round(eq.dist * AU_IN_KM);
      const illumination = roundTo(illum.phase_fraction, 3);
      const waxing = phaseAngle > 0 && phaseAngle < 180;
      const phaseNameEs = moonPhaseNameEs(phaseAngle);

      moonPhaseSummary = {
        phase_angle_deg: phaseAngle,
        illumination,
        waxing,
        phase_name_es: phaseNameEs,
        age_days: roundTo((phaseAngle / 360) * 29.530588, 1),
        distance_km: distanceKm,
      };

      if (!includeBelowHorizon && !isVisible) continue;

      solarSystem.push({
        name: spec.name,
        name_es: spec.nameEs,
        type: spec.type,
        alt_deg: altDeg,
        az_deg: azDeg,
        visible: isVisible,
        distance_km: distanceKm,
        illumination,
        phase_angle_deg: phaseAngle,
        waxing,
        phase_name_es: phaseNameEs,
      });
      continue;
    }

    if (!includeBelowHorizon && !isVisible) continue;

    solarSystem.push({
      name: spec.name,
      name_es: spec.nameEs,
      type: spec.type,
      alt_deg: altDeg,
      az_deg: azDeg,
      visible: isVisible,
      distance_au: roundTo(eq.dist, spec.type === "sun" ? 4 : 3),
    });
  }

  // 4. Eclíptica y ecuador galáctico
  const ecliptic = projectCurveSegments(
    curves.ecliptic.x,
    curves.ecliptic.y,
    curves.ecliptic.z,
    rot
  );
  const galacticEquator = projectCurveSegments(
    curves.galactic.x,
    curves.galactic.y,
    curves.galactic.z,
    rot
  );

  const lstDeg = roundTo((((Astronomy.SiderealTime(time) * 15 + lon) % 360) + 360) % 360, 3);

  return {
    metadata: {
      lat: roundTo(lat, 5),
      lon: roundTo(lon, 5),
      datetime_utc: utcString,
      timezone: tzName,
      lst_deg: lstDeg,
      mag_limit: magLimit,
      compact: false,
      ephemeris: "Astronomy Engine (VSOP87/ELP)",
      rotation_matrix: rot.map((row) => row.map((v) => roundTo(v, 6))),
    },
    stars,
    solar_system: solarSystem,
    moon_phase: moonPhaseSummary,
    constellations: visibleConstellations,
    ecliptic,
    galactic_equator: galacticEquator,
  };
}
