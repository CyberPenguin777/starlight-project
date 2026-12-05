import type {
  AltAzPoint,
  LayerConfig,
  NasaModelSpec,
  PosterFontId,
  PosterThemeId,
  ProjectionMode,
  SkyResponse,
} from "./types";

export const NASA_MODELS: NasaModelSpec[] = [
  {
    id: "moon",
    name: "La Luna",
    shortName: "La Luna",
    obliquityDeg: 6.7,
    description:
      "Nuestro vecino más cercano en el espacio. Su superficie guarda cráteres y mares oscuros formados hace miles de millones de años, y cambia de aspecto cada noche según cómo la ilumina el Sol.",
    distanceFact: "384 400 km de la Tierra",
    sizeFact: "3 474 km de diámetro",
    sourceLabel: "NASA (misión LRO)",
    optimizedGlb: "/assets/models/optimized/moon.glb",
    originalGlb: "/assets/models/original/moon.glb",
    defaultScale: 1.16,
    proceduralFallback: "moon",
  },
  {
    id: "earth",
    name: "La Tierra",
    shortName: "La Tierra",
    obliquityDeg: 23.4,
    description:
      "El punto de partida desde donde observamos el cosmos. Al girar sobre su eje y moverse alrededor del Sol, nos regala un cielo distinto en cada estación y desde cada latitud.",
    distanceFact: "150 millones de km del Sol",
    sizeFact: "12 742 km de diámetro",
    sourceLabel: "NASA (Blue Marble)",
    optimizedGlb: "/assets/models/optimized/earth.glb",
    originalGlb: "/assets/models/original/earth.glb",
    defaultScale: 1.16,
    proceduralFallback: "earth",
  },
  {
    id: "saturn",
    name: "Saturno",
    shortName: "Saturno",
    obliquityDeg: 26.7,
    description:
      "Uno de los espectáculos más memorables al mirar por un telescopio. Sus anillos brillantes están hechos de millones de fragmentos de hielo y roca que giran a su alrededor.",
    distanceFact: "1 430 millones de km del Sol",
    sizeFact: "116 460 km de diámetro",
    sourceLabel: "NASA (misión Cassini)",
    optimizedGlb: "/assets/models/optimized/saturn.glb",
    originalGlb: "/assets/models/original/saturn.glb",
    defaultScale: 1.05,
    proceduralFallback: "saturn",
  },
  {
    id: "jupiter",
    name: "Júpiter",
    shortName: "Júpiter",
    obliquityDeg: 3.1,
    description:
      "El planeta más grande del sistema solar, tan brillante en la noche que suele destacar antes que la mayoría de las estrellas. Sus franjas son inmensas corrientes de nubes y tormentas.",
    distanceFact: "778 millones de km del Sol",
    sizeFact: "139 820 km de diámetro",
    sourceLabel: "NASA (misión Juno)",
    optimizedGlb: "/assets/models/optimized/jupiter.glb",
    originalGlb: "/assets/models/original/jupiter.glb",
    defaultScale: 1.16,
    proceduralFallback: "jupiter",
  },
  {
    id: "mars",
    name: "Marte",
    shortName: "Marte",
    obliquityDeg: 25.2,
    description:
      "Conocido como el planeta rojo por el óxido de hierro que cubre su suelo. A simple vista se distingue en el cielo nocturno por su brillo anaranjado constante.",
    distanceFact: "228 millones de km del Sol",
    sizeFact: "6 779 km de diámetro",
    sourceLabel: "NASA",
    optimizedGlb: "/assets/models/optimized/mars.glb",
    originalGlb: "/assets/models/original/mars.glb",
    defaultScale: 1.16,
    proceduralFallback: "mars",
  },
  {
    id: "jwst",
    name: "Telescopio Espacial James Webb",
    shortName: "James Webb",
    obliquityDeg: 0,
    description:
      "El telescopio espacial más potente construido hasta hoy. Su espejo dorado observa luz infrarroja de galaxias muy lejanas, guarderías de estrellas y atmósferas de otros mundos.",
    distanceFact: "1.5 millones de km de la Tierra",
    sizeFact: "Espejo de 6.5 m",
    sourceLabel: "NASA",
    optimizedGlb: "/assets/models/optimized/jwst.glb",
    originalGlb: "/assets/models/original/jwst.glb",
    defaultScale: 1.12,
    proceduralFallback: "jwst",
  },
];

export interface PosterTheme {
  id: PosterThemeId;
  label: string;
  swatchColor: string;
  pageBg: string;
  diskBg: string;
  ringColor: string;
  gridColor: string;
  constellationLine: string;
  constellationLabel: string;
  eclipticLine: string;
  textColor: string;
  mutedText: string;
  compassColor: string;
  starInvert: boolean;
}

export const POSTER_THEMES: Record<PosterThemeId, PosterTheme> = {
  "deep-space": {
    id: "deep-space",
    label: "Noche profunda",
    swatchColor: "#1a2548",
    pageBg: "#070913",
    diskBg: "#0b1122",
    ringColor: "#e8c167",
    gridColor: "rgba(244, 246, 251, 0.11)",
    constellationLine: "rgba(244, 246, 251, 0.32)",
    constellationLabel: "rgba(244, 246, 251, 0.68)",
    eclipticLine: "rgba(232, 193, 103, 0.52)",
    textColor: "#f4f6fb",
    mutedText: "rgba(244, 246, 251, 0.72)",
    compassColor: "#e8c167",
    starInvert: false,
  },
  cyanotype: {
    id: "cyanotype",
    label: "Cianotipo",
    swatchColor: "#144b8c",
    pageBg: "#0a1e38",
    diskBg: "#0e294d",
    ringColor: "#c8e6ff",
    gridColor: "rgba(200, 230, 255, 0.16)",
    constellationLine: "rgba(200, 230, 255, 0.42)",
    constellationLabel: "rgba(219, 239, 255, 0.78)",
    eclipticLine: "rgba(126, 232, 250, 0.62)",
    textColor: "#eef7ff",
    mutedText: "rgba(219, 239, 255, 0.75)",
    compassColor: "#7ee8fa",
    starInvert: false,
  },
  ivory: {
    id: "ivory",
    label: "Marfil astronómico",
    swatchColor: "#f6f2e8",
    pageBg: "#f6f2e8",
    diskBg: "#fbf9f3",
    ringColor: "#252936",
    gridColor: "rgba(37, 41, 54, 0.12)",
    constellationLine: "rgba(37, 41, 54, 0.34)",
    constellationLabel: "rgba(37, 41, 54, 0.72)",
    eclipticLine: "rgba(155, 111, 24, 0.55)",
    textColor: "#1a1d26",
    mutedText: "rgba(26, 29, 38, 0.72)",
    compassColor: "#9b6f18",
    starInvert: true,
  },
  monochrome: {
    id: "monochrome",
    label: "Monocromo",
    swatchColor: "#040406",
    pageBg: "#050507",
    diskBg: "#090a0e",
    ringColor: "#e2e4ea",
    gridColor: "rgba(255, 255, 255, 0.1)",
    constellationLine: "rgba(255, 255, 255, 0.34)",
    constellationLabel: "rgba(255, 255, 255, 0.65)",
    eclipticLine: "rgba(255, 255, 255, 0.4)",
    textColor: "#ffffff",
    mutedText: "rgba(255, 255, 255, 0.68)",
    compassColor: "#ffffff",
    starInvert: false,
  },
};

export const POSTER_FONTS: Record<
  PosterFontId,
  { id: PosterFontId; label: string; titleFont: string; bodyFont: string }
> = {
  observatory: {
    id: "observatory",
    label: "Observatorio",
    titleFont: "'Space Grotesk', sans-serif",
    bodyFont: "'Inter', sans-serif",
  },
  classic: {
    id: "classic",
    label: "Clásico",
    titleFont: "'Cormorant Garamond', Georgia, serif",
    bodyFont: "'Inter', sans-serif",
  },
  minimal: {
    id: "minimal",
    label: "Minimalista",
    titleFont: "'Inter', sans-serif",
    bodyFont: "'Inter', sans-serif",
  },
};

/**
 * Proyección acimutal equidistante o estereográfica (conforme) viendo hacia el cenit:
 * Norte arriba (az=0), Este izquierda (az=90), Sur abajo (az=180), Oeste derecha (az=270).
 */
export function altAzToXY(
  altDeg: number,
  azDeg: number,
  cx: number,
  cy: number,
  radius: number,
  mode: ProjectionMode = "equidistant"
): { x: number; y: number } {
  let rNorm: number;
  if (mode === "stereographic") {
    const zenithDistRad = ((90 - altDeg) * Math.PI) / 180;
    rNorm = Math.tan(zenithDistRad / 2);
  } else {
    rNorm = 1 - altDeg / 90;
  }
  const r = radius * rNorm;
  const azRad = (azDeg * Math.PI) / 180;
  return {
    x: cx - r * Math.sin(azRad),
    y: cy - r * Math.cos(azRad),
  };
}

export function bvToStarColor(bv: number, invert = false): string {
  if (invert) {
    if (bv < 0.1) return "#1f3258";
    if (bv > 1.1) return "#5d2e1b";
    return "#1a1d26";
  }
  if (bv < 0.0) return "#cad8ff";
  if (bv < 0.4) return "#f2f5ff";
  if (bv < 0.8) return "#fff6e5";
  if (bv < 1.3) return "#ffdcb0";
  return "#ffbd88";
}

export function formatCoordinates(lat: number, lon: number): string {
  const latDir = lat >= 0 ? "N" : "S";
  const lonDir = lon >= 0 ? "E" : "O";
  return `${Math.abs(lat).toFixed(2)}° ${latDir}, ${Math.abs(lon).toFixed(2)}° ${lonDir}`;
}

export interface PixelBuffer {
  width: number;
  height: number;
  data: Uint8ClampedArray;
}

export function drawMoonPhaseDisc(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  illumination = 0.5,
  waxing = true,
  invert = false
): void {
  const lit = invert ? "#1a1d26" : "#f4f6fb";
  const dark = invert ? "#e7e1d4" : "#1a2236";

  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = dark;
  ctx.fill();
  ctx.strokeStyle = invert ? "rgba(26,29,38,0.45)" : "rgba(244,246,251,0.5)";
  ctx.lineWidth = Math.max(1, r * 0.12);
  ctx.stroke();

  ctx.clip();
  ctx.fillStyle = lit;
  const k = Math.max(0, Math.min(1, illumination));

  ctx.beginPath();
  if (waxing) {
    ctx.arc(x, y, r, -Math.PI / 2, Math.PI / 2, false);
  } else {
    ctx.arc(x, y, r, Math.PI / 2, -Math.PI / 2, false);
  }
  ctx.fill();

  const termRx = Math.abs(2 * k - 1) * r;
  ctx.beginPath();
  ctx.ellipse(x, y, termRx, r, 0, 0, Math.PI * 2);
  ctx.fillStyle = k >= 0.5 ? lit : dark;
  ctx.fill();
  ctx.restore();
}

export type MoonTextureBuffer = PixelBuffer;

/**
 * Renderiza la esfera lunar real usando el mapa NASA LRO y el ángulo solar
 * exacto de la fecha, orientando el hemisferio lunar según la latitud.
 */
export function buildMoonPhaseCanvas(
  moonBuffer: MoonTextureBuffer | null,
  phaseAngleDeg: number,
  lat: number,
  size = 640,
  lightTheme = false
): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;

  const outImg = ctx.createImageData(size, size);
  const out = outImg.data;

  const phi = (phaseAngleDeg * Math.PI) / 180;
  const hemi = lat >= 0 ? 1 : -1;
  const sx = hemi * Math.sin(phi);
  const sy = 0.08 * hemi;
  const sz = -Math.cos(phi);
  const sLen = Math.hypot(sx, sy, sz) || 1;
  const sunX = sx / sLen;
  const sunY = sy / sLen;
  const sunZ = sz / sLen;

  const src = moonBuffer?.data;
  const srcW = moonBuffer?.width ?? 0;
  const srcH = moonBuffer?.height ?? 0;

  const r = size * 0.5 - 2;
  const cx = size * 0.5;
  const cy = size * 0.5;
  const twoPi = Math.PI * 2;

  for (let py = 0; py < size; py++) {
    const ny = (cy - (py + 0.5)) / r;
    const ny2 = ny * ny;
    for (let px = 0; px < size; px++) {
      const nx = (px + 0.5 - cx) / r;
      const rr = nx * nx + ny2;
      if (rr > 1.0) continue;

      const radDist = Math.sqrt(rr);
      const edgeAA = radDist > 0.99 ? Math.max(0, (1.0 - radDist) / 0.01) : 1.0;
      const nz = Math.sqrt(Math.max(0, 1.0 - rr));

      // Muestrear textura NASA LRO centrada en el hemisferio visible desde la Tierra (u = 0.5)
      let albedo = 0.72;
      if (src && srcW > 0 && srcH > 0) {
        const tx = hemi * nx;
        const ty = hemi * ny;
        let u = 0.5 + Math.atan2(tx, nz) / twoPi;
        if (u < 0) u += 1;
        if (u >= 1) u -= 1;
        const v = 0.5 - Math.asin(Math.max(-1, Math.min(1, ty))) / Math.PI;
        const ix = Math.min(srcW - 1, Math.max(0, Math.floor(u * srcW)));
        const iy = Math.min(srcH - 1, Math.max(0, Math.floor(v * srcH)));
        const sIdx = (iy * srcW + ix) * 4;
        albedo = (0.299 * src[sIdx] + 0.587 * src[sIdx + 1] + 0.114 * src[sIdx + 2]) / 255;
      }

      // Reflectancia lunar (Lommel-Seeliger + suave caída de terminador + luz cenicienta)
      const ndotl = nx * sunX + ny * sunY + nz * sunZ;
      const diffuse = ndotl > 0 ? ndotl / (ndotl + Math.max(0.18, nz) * 0.42) : 0;
      const terminator = Math.max(0, Math.min(1, (ndotl + 0.04) / 0.08));
      const direct = diffuse * (0.35 + 0.65 * terminator);
      const earthshine = lightTheme ? 0.15 : 0.055;
      const litFactor = earthshine + (1 - earthshine) * direct;

      // Oscurecer ligeramente los mares y resaltar mesetas iluminadas con contraste natural
      const regolith = Math.pow(Math.max(0.08, Math.min(1, albedo * 1.12)), 1.08);
      const lum = regolith * litFactor;

      const dIdx = (py * size + px) * 4;
      if (lightTheme) {
        const base = 24 + lum * 212;
        out[dIdx] = Math.min(255, Math.round(base * 1.02));
        out[dIdx + 1] = Math.min(255, Math.round(base * 0.99));
        out[dIdx + 2] = Math.min(255, Math.round(base * 0.95));
      } else {
        const base = lum * 250;
        out[dIdx] = Math.min(255, Math.round(base * 1.01));
        out[dIdx + 1] = Math.min(255, Math.round(base * 0.99));
        out[dIdx + 2] = Math.min(255, Math.round(base * 0.95));
      }
      out[dIdx + 3] = Math.round(255 * edgeAA);
    }
  }

  ctx.putImageData(outImg, 0, 0);
  return canvas;
}

export interface RenderPosterOptions {
  sky: SkyResponse;
  recipient: string;
  message: string;
  localDatetime: string;
  cityLabel: string;
  layers: LayerConfig;
  projection: ProjectionMode;
  themeId: PosterThemeId;
  fontId: PosterFontId;
}

export interface RenderMoonPosterOptions {
  sky: SkyResponse;
  recipient: string;
  message: string;
  localDatetime: string;
  cityLabel: string;
  themeId: PosterThemeId;
  fontId: PosterFontId;
  moonPhaseCanvas: HTMLCanvasElement | null;
}

/** Dibuja el pie unificado de fecha, coordenadas y firma discreta en las cartas. */
function drawPosterStampAndSignature(
  ctx: CanvasRenderingContext2D,
  opts: {
    sky: SkyResponse;
    message: string;
    localDatetime: string;
    cityLabel: string;
    theme: PosterTheme;
    font: { titleFont: string; bodyFont: string };
    width: number;
    height: number;
    scale: number;
  }
): void {
  const { sky, message, localDatetime, cityLabel, theme, font, width, height, scale } = opts;
  const centerX = width / 2;

  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";

  if (message.trim()) {
    ctx.fillStyle = theme.textColor;
    ctx.font = `400 ${26 * scale}px ${font.titleFont}`;
    drawWrappedLines(ctx, message.trim(), centerX, height - 248 * scale, width * 0.78, 36 * scale);
  }

  const parsedDate = new Date(localDatetime);
  const dateLabel = Number.isNaN(parsedDate.getTime())
    ? localDatetime
    : parsedDate.toLocaleDateString("es-ES", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
      });
  const timePart = localDatetime.includes("T") ? localDatetime.split("T")[1].slice(0, 5) : "";
  const coordStr = formatCoordinates(sky.metadata.lat, sky.metadata.lon);
  const placePrefix = cityLabel.trim() ? `${cityLabel.trim().toUpperCase()} : ` : "";

  ctx.fillStyle = theme.mutedText;
  ctx.font = `500 ${15 * scale}px 'JetBrains Mono', monospace`;
  ctx.fillText(
    `${placePrefix}${dateLabel.toUpperCase()}${timePart ? ` : ${timePart}` : ""}`,
    centerX,
    height - 152 * scale
  );
  ctx.font = `400 ${13 * scale}px 'JetBrains Mono', monospace`;
  ctx.fillText(coordStr, centerX, height - 122 * scale);

  ctx.font = `400 ${11.5 * scale}px ${font.bodyFont}`;
  ctx.fillStyle = theme.mutedText;
  ctx.globalAlpha = 0.55;
  ctx.fillText("© 2026 STARLIGHT BY CYBERPENGUIN", centerX, height - 74 * scale);
  ctx.globalAlpha = 1;
}

/**
 * Renderiza una carta lunar minimalista centrada en la fase real de la fecha.
 */
export function renderMoonPoster(
  canvas: HTMLCanvasElement,
  opts: RenderMoonPosterOptions
): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const { sky, recipient, moonPhaseCanvas } = opts;
  const theme = POSTER_THEMES[opts.themeId];
  const font = POSTER_FONTS[opts.fontId];

  const width = canvas.width;
  const height = canvas.height;
  const scale = width / 1200;
  const centerX = width / 2;
  const moonCenterY = height * 0.415;
  const moonRadius = width * 0.285;

  // 1. Fondo y marco editorial limpio
  ctx.fillStyle = theme.pageBg;
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = theme.gridColor;
  ctx.lineWidth = 1.5 * scale;
  ctx.strokeRect(36 * scale, 36 * scale, width - 72 * scale, height - 72 * scale);

  // 2. Campo estelar discreto en temas oscuros, lejos del disco lunar
  if (!theme.starInvert && Array.isArray(sky.stars)) {
    const skyRadius = width * 0.44;
    for (const star of sky.stars) {
      if (star.alt_deg < 0 || star.magnitude > 4.6) continue;
      const pt = altAzToXY(star.alt_deg, star.az_deg, centerX, moonCenterY, skyRadius, "equidistant");
      if (Math.hypot(pt.x - centerX, pt.y - moonCenterY) < moonRadius * 1.24) continue;
      const sz = Math.max(0.7, (5.2 - star.magnitude) * 0.55) * scale;
      ctx.globalAlpha = 0.42;
      ctx.fillStyle = bvToStarColor(star.bv, false);
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, sz, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // 3. Disco lunar real (NASA LRO) o respaldo geométrico sin halos externos
  if (moonPhaseCanvas) {
    ctx.drawImage(
      moonPhaseCanvas,
      centerX - moonRadius,
      moonCenterY - moonRadius,
      moonRadius * 2,
      moonRadius * 2
    );
  } else {
    const mp = sky.moon_phase;
    drawMoonPhaseDisc(
      ctx,
      centerX,
      moonCenterY,
      moonRadius,
      mp?.illumination ?? 0.5,
      mp?.waxing ?? true,
      theme.starInvert
    );
  }

  // 5. Título superior y ficha lunar debajo del disco
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  if (recipient.trim()) {
    ctx.fillStyle = theme.textColor;
    ctx.font = `600 ${42 * scale}px ${font.titleFont}`;
    ctx.fillText(recipient.trim(), centerX, 108 * scale);
  }

  const moonObj = sky.solar_system.find((o) => o.type === "moon");
  const phaseInfo = sky.moon_phase ?? {
    phase_name_es: moonObj?.phase_name_es ?? "Fase lunar",
    illumination: moonObj?.illumination ?? 0.5,
    distance_km: moonObj?.distance_km ?? 384400,
    age_days: 7.4,
    phase_angle_deg: moonObj?.phase_angle_deg ?? 90,
    waxing: moonObj?.waxing ?? true,
  };

  ctx.fillStyle = theme.starInvert ? theme.textColor : theme.ringColor;
  ctx.font = `600 ${28 * scale}px ${font.titleFont}`;
  ctx.fillText(phaseInfo.phase_name_es, centerX, moonCenterY + moonRadius + 104 * scale);

  const illumPct = Math.round(phaseInfo.illumination * 100);
  const distStr = phaseInfo.distance_km.toLocaleString("es-MX");
  ctx.fillStyle = theme.mutedText;
  ctx.font = `500 ${14 * scale}px 'JetBrains Mono', monospace`;
  ctx.fillText(
    `Iluminación: ${illumPct} % : Día ${phaseInfo.age_days.toFixed(1)} : ${distStr} km`,
    centerX,
    moonCenterY + moonRadius + 142 * scale
  );

  // 6. Mensaje, fecha, coordenadas y firma compartidos
  drawPosterStampAndSignature(ctx, {
    sky,
    message: opts.message,
    localDatetime: opts.localDatetime,
    cityLabel: opts.cityLabel,
    theme,
    font,
    width,
    height,
    scale,
  });
}

/**
 * Renderiza el póster completo a cualquier resolución (1200x1550 en vista previa
 * o 2550x3300 a 300 DPI para exportación de impresión).
 */
export function renderSkyPoster(
  canvas: HTMLCanvasElement,
  opts: RenderPosterOptions
): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const { sky, recipient, message, localDatetime, cityLabel, layers, projection } = opts;
  const theme = POSTER_THEMES[opts.themeId];
  const font = POSTER_FONTS[opts.fontId];

  const width = canvas.width;
  const height = canvas.height;
  const scale = width / 1200;

  const centerX = width / 2;
  const centerY = height * 0.435;
  const radius = width * 0.416;

  // 1. Fondo del póster
  ctx.fillStyle = theme.pageBg;
  ctx.fillRect(0, 0, width, height);

  // 2. Marco sutil del pliego
  ctx.strokeStyle = theme.gridColor;
  ctx.lineWidth = 1.5 * scale;
  ctx.strokeRect(36 * scale, 36 * scale, width - 72 * scale, height - 72 * scale);

  // 3. Disco celeste
  ctx.save();
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
  ctx.fillStyle = theme.diskBg;
  ctx.fill();
  ctx.lineWidth = 2.5 * scale;
  ctx.strokeStyle = theme.ringColor;
  ctx.stroke();
  ctx.clip();

  // 5. Cuadrícula altacimutal
  if (layers.grid) {
    ctx.strokeStyle = theme.gridColor;
    ctx.lineWidth = 1 * scale;
    for (const frac of [0.333, 0.666]) {
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius * frac, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (let deg = 0; deg < 360; deg += 45) {
      const rad = (deg * Math.PI) / 180;
      ctx.beginPath();
      ctx.moveTo(centerX, centerY);
      ctx.lineTo(centerX + radius * Math.cos(rad), centerY + radius * Math.sin(rad));
      ctx.stroke();
    }
  }

  // 6. Arco de la eclíptica
  if (layers.ecliptic && Array.isArray(sky.ecliptic)) {
    ctx.save();
    ctx.strokeStyle = theme.eclipticLine;
    ctx.lineWidth = 1.4 * scale;
    ctx.setLineDash([7 * scale, 6 * scale]);
    for (const seg of sky.ecliptic) {
      drawPolyline(ctx, seg, centerX, centerY, radius, projection);
    }
    ctx.restore();
  }

  // 7. Constelaciones (líneas y nombres)
  if (layers.constellations && Array.isArray(sky.constellations)) {
    ctx.strokeStyle = theme.constellationLine;
    ctx.lineWidth = 1.15 * scale;
    for (const c of sky.constellations) {
      for (const seg of c.lines) {
        drawPolyline(ctx, seg, centerX, centerY, radius, projection);
      }
      if (layers.constellationNames && c.centroid?.visible) {
        const pt = altAzToXY(c.centroid.alt, c.centroid.az, centerX, centerY, radius, projection);
        ctx.fillStyle = theme.constellationLabel;
        ctx.font = `500 ${11 * scale}px ${font.bodyFont}`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(c.name.toUpperCase(), pt.x, pt.y);
      }
    }
  }

  // 8. Estrellas Hipparcos con color espectral B-V
  if (Array.isArray(sky.stars)) {
    for (const star of sky.stars) {
      if (star.alt_deg < 0) continue;
      const pt = altAzToXY(star.alt_deg, star.az_deg, centerX, centerY, radius, projection);
      const size = Math.max(0.65, (6.2 - star.magnitude) * 0.58) * scale;

      ctx.fillStyle = bvToStarColor(star.bv, theme.starInvert);
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, size, 0, Math.PI * 2);
      ctx.fill();

      // Halo sutil para estrellas muy brillantes (Vmag < 1.0)
      if (!theme.starInvert && star.magnitude < 1.0) {
        ctx.fillStyle = "rgba(244, 246, 251, 0.22)";
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, size * 2.1, 0, Math.PI * 2);
        ctx.fill();
      }

      if (layers.brightStarNames && star.proper_name && star.magnitude < 1.6) {
        ctx.fillStyle = theme.mutedText;
        ctx.font = `500 ${10 * scale}px ${font.bodyFont}`;
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillText(star.proper_name, pt.x + size + 4 * scale, pt.y);
      }
    }
  }

  // 9. Sistema solar (efemérides VSOP87 y ELP de Astronomy Engine)
  if (layers.solarSystem && Array.isArray(sky.solar_system)) {
    for (const obj of sky.solar_system) {
      if (obj.alt_deg < 0) continue;
      const pt = altAzToXY(obj.alt_deg, obj.az_deg, centerX, centerY, radius, projection);

      let size = 5.5 * scale;
      if (obj.name === "Moon") {
        size = 9.5 * scale;
        drawMoonPhaseDisc(
          ctx,
          pt.x,
          pt.y,
          size,
          obj.illumination ?? 0.5,
          obj.waxing ?? true,
          theme.starInvert
        );
      } else {
        let color = theme.starInvert ? "#252936" : "#d8dee9";
        if (obj.name === "Sun") {
          color = theme.starInvert ? "#b7791f" : "#ffd166";
          size = 10 * scale;
        } else if (obj.name === "Mars") {
          color = theme.starInvert ? "#c0392b" : "#ff7b6b";
          size = 6.2 * scale;
        } else if (obj.name === "Jupiter" || obj.name === "Saturn") {
          color = theme.starInvert ? "#9b6f18" : "#e8c167";
          size = 6.5 * scale;
        }
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, size, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = theme.textColor;
      ctx.font = `600 ${12.5 * scale}px ${font.bodyFont}`;
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(obj.name_es || obj.name, pt.x + size + 6 * scale, pt.y);
    }
  }

  ctx.restore();

  // 10. Rosa de los vientos
  ctx.fillStyle = theme.compassColor;
  ctx.font = `600 ${18 * scale}px ${font.titleFont}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const offset = 26 * scale;
  ctx.fillText("N", centerX, centerY - radius - offset);
  ctx.fillText("S", centerX, centerY + radius + offset);
  ctx.fillText("E", centerX - radius - offset, centerY);
  ctx.fillText("O", centerX + radius + offset, centerY);

  // 11. Tipografía y sello del póster
  ctx.fillStyle = theme.textColor;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";

  if (recipient.trim()) {
    ctx.font = `600 ${42 * scale}px ${font.titleFont}`;
    ctx.fillText(recipient.trim(), centerX, 108 * scale);
  }

  drawPosterStampAndSignature(ctx, {
    sky,
    message,
    localDatetime,
    cityLabel,
    theme,
    font,
    width,
    height,
    scale,
  });
}

function drawPolyline(
  ctx: CanvasRenderingContext2D,
  points: AltAzPoint[],
  cx: number,
  cy: number,
  radius: number,
  mode: ProjectionMode
): void {
  if (points.length < 2) return;
  ctx.beginPath();
  points.forEach((pt, idx) => {
    const pos = altAzToXY(pt.alt, pt.az, cx, cy, radius, mode);
    if (idx === 0) ctx.moveTo(pos.x, pos.y);
    else ctx.lineTo(pos.x, pos.y);
  });
  ctx.stroke();
}

function drawWrappedLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  startY: number,
  maxWidth: number,
  lineHeight: number
): void {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);

  lines.slice(0, 2).forEach((line, idx) => {
    ctx.fillText(line, cx, startY + idx * lineHeight);
  });
}
