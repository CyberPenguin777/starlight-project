/**
 * Generador reproducible de la imagen Open Graph (1200x630 px) para Starlight Project.
 * Combina la textura celeste NASA SVS #4851 con una retícula astronómica en oro estelar
 * (#E8C167) y firma CyberPenguin usando sharp (librsvg).
 *
 * Uso:
 *   node scripts/generate_og_image.mjs
 */

import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const rootDir = path.resolve(import.meta.dirname, "..");
const require = createRequire(path.join(rootDir, "sky_web", "package.json"));
const sharp = require("sharp");

const mwTexture = path.join(
  rootDir,
  "sky_web",
  "public",
  "assets",
  "textures",
  "milkyway_svs_2k.webp"
);
const outPng = path.join(rootDir, "sky_web", "public", "og-starlight.png");

const svgOverlay = `
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <radialGradient id="scrim" cx="50%" cy="50%" r="74%">
      <stop offset="0%" stop-color="#070913" stop-opacity="0.45"/>
      <stop offset="68%" stop-color="#070913" stop-opacity="0.82"/>
      <stop offset="100%" stop-color="#070913" stop-opacity="0.96"/>
    </radialGradient>
    <linearGradient id="accent" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#F1CF7F"/>
      <stop offset="100%" stop-color="#E8C167"/>
    </linearGradient>
  </defs>

  <rect width="1200" height="630" fill="url(#scrim)"/>
  <rect x="28" y="28" width="1144" height="574" rx="24" fill="none" stroke="rgba(244,246,251,0.14)" stroke-width="1.5"/>

  <g transform="translate(895 315)" fill="none">
    <circle r="205" stroke="#E8C167" stroke-opacity="0.78" stroke-width="2.2"/>
    <circle r="138" stroke="#F4F6FB" stroke-opacity="0.18" stroke-width="1"/>
    <circle r="72" stroke="#F4F6FB" stroke-opacity="0.14" stroke-width="1"/>
    <line x1="-205" y1="0" x2="205" y2="0" stroke="#F4F6FB" stroke-opacity="0.12" stroke-width="1"/>
    <line x1="0" y1="-205" x2="0" y2="205" stroke="#F4F6FB" stroke-opacity="0.12" stroke-width="1"/>
    <path d="M-120,62 L-45,-12 L18,16 L88,-68 L138,-22" stroke="#F4F6FB" stroke-opacity="0.62" stroke-width="1.6"/>
    <path d="M-45,-12 L-16,-94 L62,-112" stroke="#7EE8FA" stroke-opacity="0.62" stroke-width="1.4"/>
    <circle cx="-120" cy="62" r="4" fill="#F4F6FB"/>
    <circle cx="-45" cy="-12" r="5.5" fill="#E8C167"/>
    <circle cx="18" cy="16" r="3.5" fill="#F4F6FB"/>
    <circle cx="88" cy="-68" r="5" fill="#7EE8FA"/>
    <circle cx="138" cy="-22" r="3.5" fill="#FFD166"/>
    <circle cx="-16" cy="-94" r="4" fill="#F4F6FB"/>
    <circle cx="62" cy="-112" r="3.2" fill="#F4F6FB"/>
    <text x="0" y="-218" text-anchor="middle" fill="#E8C167" font-family="Helvetica, Arial, sans-serif" font-size="14" font-weight="700">N</text>
    <text x="0" y="230" text-anchor="middle" fill="#E8C167" font-family="Helvetica, Arial, sans-serif" font-size="14" font-weight="700">S</text>
    <text x="-222" y="5" text-anchor="middle" fill="#E8C167" font-family="Helvetica, Arial, sans-serif" font-size="14" font-weight="700">E</text>
    <text x="222" y="5" text-anchor="middle" fill="#E8C167" font-family="Helvetica, Arial, sans-serif" font-size="14" font-weight="700">O</text>
  </g>

  <g transform="translate(86 122)">
    <rect width="48" height="48" rx="14" fill="url(#accent)"/>
    <path d="M24 9L28.5 19.5L39 24L28.5 28.5L24 39L19.5 28.5L9 24L19.5 19.5L24 9Z" fill="#070913"/>
    <text x="64" y="33" fill="#F4F6FB" font-family="Helvetica, Arial, sans-serif" font-size="28" font-weight="700">Starlight</text>
  </g>

  <text x="86" y="266" fill="#F4F6FB" font-family="Helvetica, Arial, sans-serif" font-size="56" font-weight="700">El cielo exacto</text>
  <text x="86" y="330" fill="#F4F6FB" font-family="Helvetica, Arial, sans-serif" font-size="56" font-weight="700">de tu instante</text>

  <text x="86" y="394" fill="#9AA4BF" font-family="Helvetica, Arial, sans-serif" font-size="21">Descubre las estrellas, la Vía Láctea, los planetas</text>
  <text x="86" y="426" fill="#9AA4BF" font-family="Helvetica, Arial, sans-serif" font-size="21">y la Luna en cualquier fecha y lugar del mundo.</text>

  <rect x="86" y="476" width="236" height="38" rx="19" fill="rgba(232,193,103,0.16)" stroke="rgba(232,193,103,0.5)" stroke-width="1"/>
  <text x="204" y="500" text-anchor="middle" fill="#E8C167" font-family="Helvetica, Arial, sans-serif" font-size="14" font-weight="600">Datos reales de la NASA</text>

  <text x="86" y="562" fill="#7F8BA8" font-family="Helvetica, Arial, sans-serif" font-size="16">CyberPenguin : Tecnocreatividad</text>
</svg>
`;

async function main() {
  if (!fs.existsSync(mwTexture)) {
    throw new Error(`No se encontró la textura NASA SVS: ${mwTexture}`);
  }

  await sharp(mwTexture)
    .resize(1200, 630, { fit: "cover", position: "center" })
    .composite([{ input: Buffer.from(svgOverlay), top: 0, left: 0 }])
    .png({ compressionLevel: 9, palette: false })
    .toFile(outPng);

  const kb = (fs.statSync(outPng).size / 1024).toFixed(1);
  console.log(`Imagen Open Graph generada: ${outPng} (${kb} KB)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
