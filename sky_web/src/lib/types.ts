export interface SkyMetadata {
  lat: number;
  lon: number;
  datetime_utc: string;
  timezone: string;
  lst_deg: number;
  mag_limit: number;
  compact: boolean;
  ephemeris: string;
  rotation_matrix: number[][];
}

export interface SkyStar {
  name: string;
  proper_name?: string;
  type: "star";
  alt_deg: number;
  az_deg: number;
  magnitude: number;
  bv: number;
}

export interface SolarSystemObject {
  name: string;
  name_es: string;
  type: "sun" | "moon" | "planet";
  alt_deg: number;
  az_deg: number;
  visible: boolean;
  distance_au?: number;
  distance_km?: number;
  illumination?: number;
  phase_angle_deg?: number;
  waxing?: boolean;
  phase_name_es?: string;
}

export interface AltAzPoint {
  alt: number;
  az: number;
}

export interface SkyConstellation {
  id: string;
  name: string;
  centroid: {
    alt: number;
    az: number;
    visible: boolean;
  };
  lines: AltAzPoint[][];
}

export interface SkyResponse {
  metadata: SkyMetadata;
  stars: SkyStar[];
  solar_system: SolarSystemObject[];
  moon_phase?: MoonPhaseSummary;
  constellations: SkyConstellation[];
  ecliptic: AltAzPoint[][];
  galactic_equator: AltAzPoint[][];
}

export interface MoonPhaseSummary {
  phase_angle_deg: number;
  illumination: number;
  waxing: boolean;
  phase_name_es: string;
  age_days: number;
  distance_km: number;
}

export interface GeocodeResult {
  display_name: string;
  lat: number;
  lon: number;
}

export type PosterMode = "sky" | "moon";
export type ProjectionMode = "equidistant" | "stereographic";
export type PosterThemeId = "deep-space" | "cyanotype" | "ivory" | "monochrome";
export type PosterFontId = "observatory" | "classic" | "minimal";

export interface LayerConfig {
  constellations: boolean;
  constellationNames: boolean;
  brightStarNames: boolean;
  ecliptic: boolean;
  grid: boolean;
  solarSystem: boolean;
}

export type NasaModelId = "moon" | "earth" | "saturn" | "jupiter" | "mars" | "jwst";

export interface NasaModelSpec {
  id: NasaModelId;
  name: string;
  shortName: string;
  obliquityDeg: number;
  description: string;
  distanceFact: string;
  sizeFact: string;
  sourceLabel: string;
  optimizedGlb: string;
  originalGlb: string;
  defaultScale: number;
  proceduralFallback: "moon" | "earth" | "saturn" | "jupiter" | "mars" | "jwst";
}
