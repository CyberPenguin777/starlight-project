"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Crosshair,
  Download,
  FileText,
  Loader2,
  MapPin,
  Moon,
  Search,
  Sparkles,
} from "lucide-react";
import {
  POSTER_THEMES,
  buildMoonPhaseCanvas,
  formatCoordinates,
  renderMoonPoster,
  renderSkyPoster,
  type MoonTextureBuffer,
} from "@/lib/astronomy";
import type {
  GeocodeResult,
  LayerConfig,
  PosterMode,
  PosterThemeId,
  SkyResponse,
} from "@/lib/types";

const LocationMapPicker = dynamic(() => import("./LocationMapPicker"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[210px] w-full items-center justify-center rounded-xl bg-[var(--bg-void)]">
      <span className="font-telemetry text-xs text-[var(--text-muted)]">Cargando mapa...</span>
    </div>
  ),
});

const DEFAULT_LAYERS: LayerConfig = {
  constellations: true,
  constellationNames: true,
  brightStarNames: true,
  ecliptic: false,
  grid: true,
  solarSystem: true,
};

const DEFAULT_LAT = 20.689;
const DEFAULT_LON = -88.201;
// La carta lunar solo dibuja estrellas tenues de fondo (Vmag <= 4.6): pedir menos datos
const SKY_MAG_LIMIT = 6.0;
const MOON_MAG_LIMIT = 4.6;

function getDefaultTonightDatetime(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}T21:00`;
}

interface StarMapStudioProps {
  mode?: PosterMode;
  initialSky?: SkyResponse | null;
  initialDatetime?: string;
}

export function StarMapStudio({
  mode = "sky",
  initialSky = null,
  initialDatetime = "",
}: StarMapStudioProps) {
  const isMoon = mode === "moon";

  const [lat, setLat] = useState(DEFAULT_LAT);
  const [lon, setLon] = useState(DEFAULT_LON);
  const [cityLabel, setCityLabel] = useState("");
  const [localDatetime, setLocalDatetime] = useState(initialDatetime);
  const [recipient, setRecipient] = useState("");
  const [message, setMessage] = useState("");
  const [themeId, setThemeId] = useState<PosterThemeId>("deep-space");

  const [searchQuery, setSearchQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [showMapPicker, setShowMapPicker] = useState(false);
  const [showDownloadMenu, setShowDownloadMenu] = useState(false);

  const [skyData, setSkyData] = useState<SkyResponse | null>(initialSky);
  const [loadingSky, setLoadingSky] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const moonBufferRef = useRef<MoonTextureBuffer | null>(null);
  const [moonTexLoaded, setMoonTexLoaded] = useState(false);

  // Precargar textura lunar NASA LRO solo en Carta lunar
  useEffect(() => {
    if (!isMoon || moonBufferRef.current) return;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const off = document.createElement("canvas");
      off.width = img.naturalWidth;
      off.height = img.naturalHeight;
      const ctx = off.getContext("2d", { willReadFrequently: true });
      if (!ctx) return;
      ctx.drawImage(img, 0, 0);
      moonBufferRef.current = {
        width: off.width,
        height: off.height,
        data: ctx.getImageData(0, 0, off.width, off.height).data,
      };
      setMoonTexLoaded(true);
    };
    img.src = "/assets/textures/moon_lro_1k.webp";
  }, [isMoon]);

  const fetchSky = useCallback(
    async (params: { lat: number; lon: number; localDatetime: string }) => {
      if (!params.localDatetime) return;
      setLoadingSky(true);
      setErrorMessage(null);

      try {
        const res = await fetch("/api/v1/sky", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            lat: params.lat,
            lon: params.lon,
            local_datetime: params.localDatetime,
            mag_limit: isMoon ? MOON_MAG_LIMIT : SKY_MAG_LIMIT,
            include_below_horizon: false,
          }),
        });

        if (!res.ok) {
          const errBody = await res.json().catch(() => ({}));
          throw new Error(
            typeof errBody.detail === "string"
              ? errBody.detail
              : isMoon
                ? "No fue posible preparar la carta lunar."
                : "No fue posible preparar el mapa estelar."
          );
        }

        const data: SkyResponse = await res.json();
        setSkyData(data);
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : "No pudimos cargar la vista en este momento.";
        setErrorMessage(msg);
      } finally {
        setLoadingSky(false);
      }
    },
    [isMoon]
  );

  // Vista previa neutra de la noche actual (solo pide al servidor si no llegó prerenderizada)
  useEffect(() => {
    if (initialSky && initialDatetime) return;
    const tonight = getDefaultTonightDatetime();
    setLocalDatetime(tonight);
    fetchSky({ lat: DEFAULT_LAT, lon: DEFAULT_LON, localDatetime: tonight });
  }, [fetchSky, initialSky, initialDatetime]);

  // Solo recalcular el disco lunar cuando cambia entre papel claro y oscuro
  const lightMoonTheme = POSTER_THEMES[themeId].starInvert;
  const projectedMoon = useMemo(() => {
    if (typeof document === "undefined" || !isMoon || !skyData) return null;
    const moonObj = skyData.solar_system.find((o) => o.type === "moon");
    const angle = skyData.moon_phase?.phase_angle_deg ?? moonObj?.phase_angle_deg ?? 90;
    return buildMoonPhaseCanvas(
      moonTexLoaded ? moonBufferRef.current : null,
      angle,
      skyData.metadata.lat,
      400,
      lightMoonTheme
    );
  }, [isMoon, skyData, lightMoonTheme, moonTexLoaded]);

  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas || !skyData || !localDatetime) return;

    if (isMoon) {
      renderMoonPoster(canvas, {
        sky: skyData,
        recipient,
        message,
        localDatetime,
        cityLabel,
        themeId,
        fontId: "observatory",
        moonPhaseCanvas: projectedMoon,
      });
      return;
    }

    renderSkyPoster(canvas, {
      sky: skyData,
      recipient,
      message,
      localDatetime,
      cityLabel,
      layers: DEFAULT_LAYERS,
      projection: "equidistant",
      themeId,
      fontId: "observatory",
    });
  }, [
    isMoon,
    skyData,
    recipient,
    message,
    localDatetime,
    cityLabel,
    themeId,
    projectedMoon,
  ]);

  const handleSearchCity = async () => {
    const q = searchQuery.trim();
    if (q.length < 2) {
      setErrorMessage("Escribe al menos 2 caracteres para buscar una ciudad.");
      return;
    }
    setSearching(true);
    setErrorMessage(null);

    try {
      const res = await fetch(`/api/v1/geocode?q=${encodeURIComponent(q)}`);
      if (!res.ok) throw new Error("No fue posible consultar el servicio de ubicaciones.");
      const items: GeocodeResult[] = await res.json();
      if (!items.length) {
        setErrorMessage("No se encontró esa ciudad. Prueba otro nombre o abre el mapa.");
        return;
      }
      const best = items[0];
      const shortName = best.display_name.split(",").slice(0, 2).join(", ");
      setLat(best.lat);
      setLon(best.lon);
      setCityLabel(shortName);
      fetchSky({ lat: best.lat, lon: best.lon, localDatetime });
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Error al buscar la ubicación."
      );
    } finally {
      setSearching(false);
    }
  };

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      setErrorMessage("Tu navegador no permite geolocalización.");
      return;
    }
    setErrorMessage(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const nextLat = Number(pos.coords.latitude.toFixed(4));
        const nextLon = Number(pos.coords.longitude.toFixed(4));
        setLat(nextLat);
        setLon(nextLon);
        setCityLabel("Mi ubicación");
        fetchSky({ lat: nextLat, lon: nextLon, localDatetime });
      },
      () => {
        setErrorMessage("No se otorgó permiso para leer tu ubicación.");
      }
    );
  };

  const buildHighResCanvas = (): HTMLCanvasElement | null => {
    if (!skyData || !localDatetime) return null;
    const hiCanvas = document.createElement("canvas");
    hiCanvas.width = 2550;
    hiCanvas.height = 3300;
    if (isMoon) {
      const moonObj = skyData.solar_system.find((o) => o.type === "moon");
      const angle = skyData.moon_phase?.phase_angle_deg ?? moonObj?.phase_angle_deg ?? 90;
      const hiMoon = buildMoonPhaseCanvas(
        moonBufferRef.current,
        angle,
        skyData.metadata.lat,
        1320,
        POSTER_THEMES[themeId].starInvert
      );
      renderMoonPoster(hiCanvas, {
        sky: skyData,
        recipient,
        message,
        localDatetime,
        cityLabel,
        themeId,
        fontId: "observatory",
        moonPhaseCanvas: hiMoon,
      });
      return hiCanvas;
    }
    renderSkyPoster(hiCanvas, {
      sky: skyData,
      recipient,
      message,
      localDatetime,
      cityLabel,
      layers: DEFAULT_LAYERS,
      projection: "equidistant",
      themeId,
      fontId: "observatory",
    });
    return hiCanvas;
  };

  const handleDownloadPng = () => {
    const hiCanvas = buildHighResCanvas();
    if (!hiCanvas) return;
    const prefix = isMoon ? "starlight-luna" : "starlight";
    const link = document.createElement("a");
    link.download = `${prefix}-${localDatetime.slice(0, 10)}.png`;
    link.href = hiCanvas.toDataURL("image/png");
    link.click();
    setShowDownloadMenu(false);
  };

  const handleDownloadPdf = async () => {
    const hiCanvas = buildHighResCanvas();
    if (!hiCanvas) return;
    const prefix = isMoon ? "starlight-luna" : "starlight";
    setExportingPdf(true);
    try {
      const { jsPDF } = await import("jspdf");
      const imgData = hiCanvas.toDataURL("image/jpeg", 0.94);
      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "letter",
      });
      pdf.addImage(
        imgData,
        "JPEG",
        0,
        0,
        pdf.internal.pageSize.getWidth(),
        pdf.internal.pageSize.getHeight()
      );
      pdf.save(`${prefix}-${localDatetime.slice(0, 10)}.pdf`);
    } finally {
      setExportingPdf(false);
      setShowDownloadMenu(false);
    }
  };

  return (
    <section id="estudio" aria-labelledby="heading-estudio" className="mx-auto max-w-6xl px-6 py-10">
      <div className="mx-auto max-w-2xl text-center">
        <h1
          id="heading-estudio"
          className="font-display text-3xl font-bold text-[var(--text-primary)] sm:text-4xl"
        >
          {isMoon ? "Crea tu carta lunar" : "Crea tu mapa estelar"}
        </h1>
        <p className="mt-2.5 text-balance text-sm text-[var(--text-secondary)] sm:text-base">
          {isMoon
            ? "Elige una fecha y un lugar para retratar la fase exacta de la Luna."
            : "Elige una fecha y un lugar para retratar el cielo exacto de ese instante."}
        </p>
      </div>

      <div className="mx-auto mt-8 grid max-w-4xl grid-cols-1 items-stretch justify-center gap-8 lg:grid-cols-[minmax(0,26rem)_minmax(0,32rem)]">
        {/* Panel minimalista centrado: 4 controles esenciales sin ruido adicional */}
        <aside className="flex flex-col justify-center rounded-[20px] bg-[var(--bg-surface)] p-6">
          <form
            className="space-y-5"
            onSubmit={(e) => {
              e.preventDefault();
              fetchSky({ lat, lon, localDatetime });
            }}
          >
            {/* 1. Fecha y hora */}
            <div>
              <label
                htmlFor="studio-datetime"
                className="mb-1.5 block text-center text-xs font-medium text-[var(--text-secondary)]"
              >
                Fecha y hora
              </label>
              <input
                id="studio-datetime"
                type="datetime-local"
                className="field-input font-telemetry text-center"
                value={localDatetime}
                onChange={(e) => setLocalDatetime(e.target.value)}
                required
              />
            </div>

            {/* 2. Ciudad o lugar */}
            <div className="space-y-2.5">
              <label
                htmlFor="studio-search"
                className="block text-center text-xs font-medium text-[var(--text-secondary)]"
              >
                Ciudad o lugar
              </label>

              <div className="flex gap-2">
                <input
                  id="studio-search"
                  type="text"
                  className="field-input"
                  placeholder="Ej. Mérida, Madrid, Tokio"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleSearchCity();
                    }
                  }}
                />
                <button
                  type="button"
                  onClick={handleSearchCity}
                  disabled={searching}
                  aria-label="Buscar ciudad"
                  className="btn-outline shrink-0 px-3.5"
                >
                  {searching ? (
                    <Loader2 size={16} strokeWidth={1.85} className="animate-spin" />
                  ) : (
                    <Search size={16} strokeWidth={1.85} />
                  )}
                </button>
              </div>

              <div className="flex items-center justify-center gap-5 pt-0.5">
                <button
                  type="button"
                  onClick={handleUseMyLocation}
                  className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-[var(--accent-gold)] hover:underline"
                >
                  <Crosshair size={13} strokeWidth={1.85} aria-hidden="true" />
                  <span>Mi ubicación</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowMapPicker((v) => !v)}
                  className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-[var(--accent-cyan)] hover:underline"
                >
                  <MapPin size={13} strokeWidth={1.85} aria-hidden="true" />
                  <span>{showMapPicker ? "Ocultar mapa" : "Elegir en mapa"}</span>
                </button>
              </div>

              {showMapPicker ? (
                <LocationMapPicker
                  lat={lat}
                  lon={lon}
                  onChange={(nextLat, nextLon) => {
                    setLat(nextLat);
                    setLon(nextLon);
                    setCityLabel("Punto en mapa");
                    fetchSky({ lat: nextLat, lon: nextLon, localDatetime });
                  }}
                />
              ) : null}

              {cityLabel ? (
                <p className="font-telemetry text-center text-[11px] text-[var(--text-muted)]">
                  {cityLabel} : {formatCoordinates(lat, lon)}
                </p>
              ) : null}
            </div>

            {/* 3. Dedicatoria */}
            <div className="space-y-3">
              <div>
                <label
                  htmlFor="studio-recipient"
                  className="mb-1.5 block text-center text-xs font-medium text-[var(--text-secondary)]"
                >
                  Título o dedicatoria
                </label>
                <input
                  id="studio-recipient"
                  type="text"
                  maxLength={44}
                  className="field-input text-center"
                  placeholder="Ej. Ana y Carlos"
                  value={recipient}
                  onChange={(e) => setRecipient(e.target.value)}
                />
              </div>

              <div>
                <label
                  htmlFor="studio-message"
                  className="mb-1.5 block text-center text-xs font-medium text-[var(--text-secondary)]"
                >
                  Mensaje breve (opcional)
                </label>
                <textarea
                  id="studio-message"
                  rows={2}
                  maxLength={120}
                  className="field-input resize-none text-center"
                  placeholder="Escribe una frase breve..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                />
                <p className="font-telemetry mt-1 text-center text-[11px] text-[var(--text-muted)]">
                  {message.length} de 120
                </p>
              </div>
            </div>

            {/* 4. Estilo visual minimalista con acento sólido y franja de color simétrica */}
            <div>
              <p className="mb-2 text-center text-xs font-medium text-[var(--text-secondary)]">
                Estilo visual
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                {Object.values(POSTER_THEMES).map((theme) => {
                  const active = theme.id === themeId;
                  return (
                    <button
                      key={theme.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setThemeId(theme.id)}
                      className={`flex min-h-[44px] w-full cursor-pointer items-stretch overflow-hidden rounded-xl border-0 text-xs transition-colors duration-150 ${
                        active
                          ? "bg-[var(--accent-gold)] font-semibold text-[var(--accent-gold-ink)]"
                          : "bg-[#161e36] font-medium text-[var(--text-primary)] hover:bg-[#1e2948]"
                      }`}
                    >
                      <span className="flex flex-1 items-center justify-center px-2.5 py-2 text-center leading-tight">
                        {theme.label}
                      </span>
                      <span
                        aria-hidden="true"
                        className="w-7 shrink-0 rounded-r-xl"
                        style={{ backgroundColor: theme.swatchColor }}
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            <button type="submit" disabled={loadingSky} className="btn-gold w-full">
              {loadingSky ? (
                <Loader2 size={17} strokeWidth={1.85} className="animate-spin" />
              ) : isMoon ? (
                <Moon size={17} strokeWidth={1.85} />
              ) : (
                <Sparkles size={17} strokeWidth={1.85} />
              )}
              <span>
                {loadingSky
                  ? "Preparando vista..."
                  : isMoon
                    ? "Actualizar carta"
                    : "Actualizar mapa"}
              </span>
            </button>
          </form>
        </aside>

        {/* Lienzo de vista previa + botón Descargar centrado simétricamente */}
        <div className="space-y-5">
          <div className="relative overflow-hidden rounded-[22px] bg-[#070913] shadow-[0_24px_64px_rgba(0,0,0,0.45)]">
            <canvas
              ref={previewCanvasRef}
              width={1200}
              height={1550}
              className="block h-auto w-full"
              aria-label={
                isMoon
                  ? "Vista previa de la carta lunar"
                  : "Vista previa del mapa estelar"
              }
            />

            {loadingSky ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[rgba(7,9,19,0.72)]">
                <Loader2
                  size={28}
                  strokeWidth={1.85}
                  className="animate-spin text-[var(--accent-gold)]"
                />
                <span className="font-telemetry text-xs text-[var(--text-primary)]">
                  {isMoon ? "Calculando la fase lunar..." : "Dibujando las estrellas de esa noche..."}
                </span>
              </div>
            ) : null}
          </div>

          <div className="flex flex-col items-center gap-3">
            {errorMessage ? (
              <p role="alert" className="text-center text-xs font-medium text-[var(--accent-coral)]">
                {errorMessage}
              </p>
            ) : null}

            <div className="relative inline-flex justify-center">
              <button
                type="button"
                disabled={!skyData}
                aria-expanded={showDownloadMenu}
                onClick={() => setShowDownloadMenu((prev) => !prev)}
                className="btn-gold min-w-[180px] text-xs"
              >
                <Download size={15} strokeWidth={1.85} aria-hidden="true" />
                <span>Descargar</span>
              </button>

              {showDownloadMenu ? (
                <div
                  className="liquid-glass absolute bottom-14 left-1/2 z-20 flex w-48 -translate-x-1/2 flex-col gap-1 rounded-2xl p-2"
                  style={{ background: "rgba(9, 13, 27, 0.95)" }}
                >
                  <button
                    type="button"
                    onClick={handleDownloadPng}
                    className="flex min-h-[40px] cursor-pointer items-center gap-2.5 rounded-xl px-3 text-left text-xs font-medium text-[var(--text-primary)] hover:bg-[rgba(244,246,251,0.08)]"
                  >
                    <Download size={14} strokeWidth={1.85} className="text-[var(--accent-gold)]" />
                    <span>Imagen PNG</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadPdf}
                    disabled={exportingPdf}
                    className="flex min-h-[40px] cursor-pointer items-center gap-2.5 rounded-xl px-3 text-left text-xs font-medium text-[var(--text-primary)] hover:bg-[rgba(244,246,251,0.08)]"
                  >
                    {exportingPdf ? (
                      <Loader2 size={14} strokeWidth={1.85} className="animate-spin text-[var(--accent-gold)]" />
                    ) : (
                      <FileText size={14} strokeWidth={1.85} className="text-[var(--accent-gold)]" />
                    )}
                    <span>{exportingPdf ? "Generando PDF..." : "Documento PDF"}</span>
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
