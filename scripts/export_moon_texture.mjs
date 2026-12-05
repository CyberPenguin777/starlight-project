#!/usr/bin/env node
/**
 * Extrae la textura optimizada NASA LRO embebida en `moon.glb`
 * hacia `sky_web/public/assets/textures/moon_lro_1k.webp` para su uso
 * directo en cartas lunares 2D de alta resolución.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

const glbPath = path.join(ROOT, "sky_web", "public", "assets", "models", "optimized", "moon.glb");
const outPath = path.join(ROOT, "sky_web", "public", "assets", "textures", "moon_lro_1k.webp");

const data = fs.readFileSync(glbPath);
const jsonLength = data.readUInt32LE(12);
const gltf = JSON.parse(data.subarray(20, 20 + jsonLength).toString("utf8"));
const binStart = 20 + jsonLength + 8;
const bin = data.subarray(binStart);

const imgSpec = gltf.images?.[0];
if (!imgSpec || typeof imgSpec.bufferView !== "number") {
  throw new Error("No se encontró textura embebida válida en moon.glb.");
}

const bv = gltf.bufferViews[imgSpec.bufferView];
const byteOffset = bv.byteOffset || 0;
const imgBytes = bin.subarray(byteOffset, byteOffset + bv.byteLength);

fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, imgBytes);
console.log(
  `Escrito ${path.relative(ROOT, outPath)} (${(imgBytes.length / 1024).toFixed(1)} KB, ${imgSpec.mimeType || "image/webp"})`
);
