/**
 * Coreografía compartida del Acto 2 (Tierra en horizonte orbital + cielo real).
 * Mantiene sincronizados el globo 3D, el lienzo estelar y los textos del scroll.
 */

export interface EarthStopSpec {
  id: "merida" | "atacama" | "tromso";
  place: string;
  lat: number;
  lon: number;
}

export const EARTH_STOPS: EarthStopSpec[] = [
  { id: "merida", place: "Mérida, Yucatán", lat: 20.55, lon: -89.15 },
  { id: "atacama", place: "Atacama, Chile", lat: -23.0234, lon: -67.7538 },
  { id: "tromso", place: "Tromsø, Noruega", lat: 69.6492, lon: 18.9553 },
];

function smoothstep01(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

/**
 * Mapea progreso normalizado del scroll [0, 1] a una etapa continua [0, 2]
 * con mesetas de lectura estables en cada una de las 3 paradas.
 */
export function threeStopStage(p: number): number {
  const clamped = Math.max(0, Math.min(1, p));
  if (clamped <= 0.16) return 0;
  if (clamped < 0.42) return smoothstep01((clamped - 0.16) / 0.26);
  if (clamped <= 0.58) return 1;
  if (clamped < 0.84) return 1 + smoothstep01((clamped - 0.58) / 0.26);
  return 2;
}

export const earthStageProgress = threeStopStage;

/** Índice discreto de etapa activa (0, 1 o 2) alineado con las transiciones. */
export function threeStopBeatIndex(p: number): number {
  if (p < 0.29) return 0;
  if (p < 0.71) return 1;
  return 2;
}

export const earthBeatIndex = threeStopBeatIndex;

/**
 * Mapea progreso normalizado del scroll [0, 1] a una etapa continua [0, 3]
 * con 4 mesetas de lectura estables para el ciclo lunar.
 */
export function fourStopStage(p: number): number {
  const c = Math.max(0, Math.min(1, p));
  if (c <= 0.11) return 0;
  if (c < 0.30) return smoothstep01((c - 0.11) / 0.19);
  if (c <= 0.41) return 1;
  if (c < 0.60) return 1 + smoothstep01((c - 0.41) / 0.19);
  if (c <= 0.71) return 2;
  if (c < 0.90) return 2 + smoothstep01((c - 0.71) / 0.19);
  return 3;
}

/** Índice discreto de etapa activa (0, 1, 2 o 3) para 4 paradas. */
export function fourStopBeatIndex(p: number): number {
  if (p < 0.205) return 0;
  if (p < 0.505) return 1;
  if (p < 0.805) return 2;
  return 3;
}
