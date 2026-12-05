"use client";

import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Download } from "lucide-react";
import { NASA_MODELS } from "@/lib/astronomy";
import type { NasaModelId, NasaModelSpec } from "@/lib/types";

const PlanetViewer3D = dynamic(() => import("./PlanetViewer3D"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[440px] w-full items-center justify-center">
      <span className="font-telemetry text-xs text-[var(--text-secondary)]">
        Preparando vista 3D...
      </span>
    </div>
  ),
});

const VALID_IDS = new Set<NasaModelId>(["moon", "earth", "saturn", "jupiter", "mars", "jwst"]);

function wrapCardLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = candidate;
    }
  }
  if (current) lines.push(current);
  return lines.slice(0, 4);
}

async function renderModelFactCard(
  model: NasaModelSpec,
  snapshotUrl: string | null
): Promise<HTMLCanvasElement> {
  const width = 1200;
  const height = 1500;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;

  // Fondo profundo y marco sutil editorial
  ctx.fillStyle = "#070913";
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = "rgba(244, 246, 251, 0.12)";
  ctx.lineWidth = 2;
  ctx.strokeRect(36, 36, width - 72, height - 72);

  // Resplandor radial discreto detrás del astro
  const bgGlow = ctx.createRadialGradient(600, 440, 40, 600, 440, 420);
  bgGlow.addColorStop(0, "rgba(20, 27, 51, 0.85)");
  bgGlow.addColorStop(1, "rgba(7, 9, 19, 0)");
  ctx.fillStyle = bgGlow;
  ctx.fillRect(100, 60, 1000, 760);

  // Instantánea del visor WebGL 3D preservando proporción
  if (snapshotUrl) {
    await new Promise<void>((resolve) => {
      const img = new Image();
      img.onload = () => {
        const boxW = 940;
        const boxH = 740;
        const ratio = Math.min(boxW / img.width, boxH / img.height);
        const drawW = img.width * ratio;
        const drawH = img.height * ratio;
        const drawX = (width - drawW) / 2;
        const drawY = 70 + (boxH - drawH) / 2;
        ctx.drawImage(img, drawX, drawY, drawW, drawH);
        resolve();
      };
      img.onerror = () => resolve();
      img.src = snapshotUrl;
    });
  }

  // Título centrado
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#f4f6fb";
  ctx.font = "700 44px 'Space Grotesk', sans-serif";
  ctx.fillText(model.name, width / 2, 885);

  // Descripción centrada
  ctx.fillStyle = "#9aa4bf";
  ctx.font = "400 22px 'Inter', sans-serif";
  const descLines = wrapCardLines(ctx, model.description, 940);
  descLines.forEach((line, idx) => {
    ctx.fillText(line, width / 2, 946 + idx * 34);
  });

  // Divisor fino antes de los datos
  ctx.strokeStyle = "rgba(244, 246, 251, 0.12)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(150, 1138);
  ctx.lineTo(1050, 1138);
  ctx.stroke();

  // Fila simétrica de 3 datos
  const columns = [
    { label: "DISTANCIA", value: model.distanceFact, x: 255, color: "#e8c167" },
    { label: "TAMAÑO", value: model.sizeFact, x: 600, color: "#f4f6fb" },
    { label: "FUENTE", value: model.sourceLabel, x: 945, color: "#f4f6fb" },
  ];

  for (const col of columns) {
    ctx.fillStyle = "#7f8ba8";
    ctx.font = "500 15px 'Inter', sans-serif";
    ctx.fillText(col.label, col.x, 1205);

    ctx.fillStyle = col.color;
    ctx.font = "600 21px 'JetBrains Mono', monospace";
    ctx.fillText(col.value, col.x, 1245);
  }

  // Firma minimalista al pie
  ctx.fillStyle = "rgba(244, 246, 251, 0.52)";
  ctx.font = "400 13px 'Inter', sans-serif";
  ctx.fillText("© 2026 STARLIGHT BY CYBERPENGUIN", width / 2, height - 76);

  return canvas;
}

export function SolarGallery3D() {
  const searchParams = useSearchParams();
  const initialParam = searchParams.get("modelo") as NasaModelId | null;
  const [selectedId, setSelectedId] = useState<NasaModelId>(
    initialParam && VALID_IDS.has(initialParam) ? initialParam : "saturn"
  );
  const [exportingCard, setExportingCard] = useState(false);

  const captureFnRef = useRef<(() => string | null) | null>(null);
  const handleRegisterCapture = useCallback((fn: (() => string | null) | null) => {
    captureFnRef.current = fn;
  }, []);

  useEffect(() => {
    if (initialParam && VALID_IDS.has(initialParam)) {
      setSelectedId(initialParam);
    }
  }, [initialParam]);

  const activeModel = NASA_MODELS.find((m) => m.id === selectedId) ?? NASA_MODELS[0];

  const handleDownloadCard = async () => {
    setExportingCard(true);
    try {
      const snapshotUrl = captureFnRef.current ? captureFnRef.current() : null;
      const cardCanvas = await renderModelFactCard(activeModel, snapshotUrl);
      const link = document.createElement("a");
      link.download = `starlight-ficha-${activeModel.id}.png`;
      link.href = cardCanvas.toDataURL("image/png");
      link.click();
    } finally {
      setExportingCard(false);
    }
  };

  return (
    <section id="visor-3d" aria-labelledby="heading-visor-3d" className="mx-auto max-w-6xl px-6 py-10">
      <div className="mx-auto max-w-2xl text-center">
        <h1
          id="heading-visor-3d"
          className="font-display text-3xl font-bold text-[var(--text-primary)] sm:text-4xl"
        >
          Explora el espacio en 3D
        </h1>
        <p className="mt-2.5 text-balance text-sm text-[var(--text-secondary)] sm:text-base">
          Elige un astro o nave espacial y activa el giro libre cuando quieras inspeccionarlo.
        </p>
      </div>

      {/* Cuadrícula simétrica adaptable para los modelos actuales y futuros */}
      <div
        className="mx-auto mt-7 grid max-w-2xl grid-cols-2 gap-2.5 sm:grid-cols-3"
        role="tablist"
        aria-label="Seleccionar modelo 3D"
      >
        {NASA_MODELS.map((item) => {
          const active = item.id === activeModel.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSelectedId(item.id)}
              className={`flex min-h-[42px] cursor-pointer items-center justify-center rounded-full px-4 py-2 text-center text-xs font-medium transition-colors duration-150 ${
                active
                  ? "bg-[var(--accent-gold)] text-[var(--accent-gold-ink)]"
                  : "bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              {item.shortName}
            </button>
          );
        })}
      </div>

      <div className="mt-10 grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <PlanetViewer3D
            model={activeModel}
            mode="interactive"
            frameless
            heightClass="h-[380px] sm:h-[490px]"
            onRegisterCapture={handleRegisterCapture}
          />
        </div>

        <aside className="space-y-6 rounded-[20px] bg-[var(--bg-surface)] p-6 text-center sm:p-7 lg:col-span-4">
          <h2 className="font-display text-2xl font-bold text-[var(--text-primary)] text-balance">
            {activeModel.name}
          </h2>

          <p className="text-balance text-sm leading-relaxed text-[var(--text-secondary)]">
            {activeModel.description}
          </p>

          <dl className="space-y-3.5 border-t border-[var(--border-subtle)] pt-5 text-xs">
            <div className="space-y-1">
              <dt className="text-[var(--text-muted)]">Distancia</dt>
              <dd className="font-telemetry text-[var(--accent-gold)]">
                {activeModel.distanceFact}
              </dd>
            </div>
            <div className="space-y-1">
              <dt className="text-[var(--text-muted)]">Tamaño</dt>
              <dd className="font-telemetry text-[var(--text-secondary)]">
                {activeModel.sizeFact}
              </dd>
            </div>
            <div className="space-y-1">
              <dt className="text-[var(--text-muted)]">Fuente</dt>
              <dd className="font-medium text-[var(--text-primary)]">{activeModel.sourceLabel}</dd>
            </div>
          </dl>

          <div className="flex justify-center pt-1">
            <button
              type="button"
              onClick={handleDownloadCard}
              disabled={exportingCard}
              className="btn-gold text-xs"
              style={{ minHeight: "42px" }}
            >
              <Download size={14} strokeWidth={1.85} aria-hidden="true" />
              <span>{exportingCard ? "Generando ficha..." : "Descargar ficha"}</span>
            </button>
          </div>
        </aside>
      </div>
    </section>
  );
}
