"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowDown, Globe, Moon, Sparkles } from "lucide-react";
import { NASA_MODELS } from "@/lib/astronomy";
import { earthBeatIndex, fourStopBeatIndex } from "@/lib/earthChoreography";

const PlanetViewer3D = dynamic(() => import("./PlanetViewer3D"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center">
      <span className="font-telemetry text-xs text-[var(--text-muted)]">
        Preparando vista 3D...
      </span>
    </div>
  ),
});

const EARTH_BEATS = [
  {
    place: "Mérida, Yucatán",
    title: "El cielo cambia según el lugar",
    body: "En las noches de invierno sobre Yucatán destacan Orión, Tauro y el brillo azulado de Sirio.",
  },
  {
    place: "Atacama, Chile",
    title: "El corazón de la Vía Láctea",
    body: "En el hemisferio sur nuestra galaxia cruza casi sobre tu cabeza junto a Escorpio y Sagitario.",
  },
  {
    place: "Tromsø, Noruega",
    title: "Estrellas que nunca se ocultan",
    body: "Cerca del polo norte, la estrella Polar y Casiopea giran en lo alto toda la noche.",
  },
];

const MOON_BEATS = [
  {
    title: "Luna nueva",
    body: "La cara visible queda en sombra al alinearse con el Sol.",
  },
  {
    title: "Cuarto creciente",
    body: "Las sombras diagonales revelan sus cráteres en relieve.",
  },
  {
    title: "Luna llena",
    body: "El disco completo refleja la luz directa del Sol.",
  },
  {
    title: "Cuarto menguante",
    body: "La luz retrocede lentamente antes de iniciar un nuevo ciclo.",
  },
];

function computeSectionProgress(section: HTMLElement | null): number {
  if (!section) return 0;
  const rect = section.getBoundingClientRect();
  const totalTravel = Math.max(1, rect.height - window.innerHeight);
  const traveled = -rect.top;
  return Math.max(0, Math.min(1, traveled / totalTravel));
}

function computeViewportProgress(section: HTMLElement | null): number {
  if (!section) return 0;
  const rect = section.getBoundingClientRect();
  const startOffset = 60;
  const totalSpan = Math.max(1, rect.height + 64 - startOffset);
  const traveled = window.innerHeight - startOffset - rect.top;
  return Math.max(0, Math.min(1, traveled / totalSpan));
}

export function HomeScrolly() {
  const heroBgRef = useRef<HTMLDivElement | null>(null);
  const earthSectionRef = useRef<HTMLElement | null>(null);
  const moonSectionRef = useRef<HTMLElement | null>(null);
  const saturnSectionRef = useRef<HTMLElement | null>(null);

  const earthProgressRef = useRef(0);
  const moonProgressRef = useRef(0);
  const saturnProgressRef = useRef(0);

  const [earthBeat, setEarthBeat] = useState(0);
  const [moonBeat, setMoonBeat] = useState(0);

  const earthModel = NASA_MODELS.find((m) => m.id === "earth")!;
  const moonModel = NASA_MODELS.find((m) => m.id === "moon")!;
  const saturnModel = NASA_MODELS.find((m) => m.id === "saturn")!;

  // Control pasivo del progreso de scroll para cada acto del scrollytelling
  useEffect(() => {
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const updateProgress = () => {
      if (heroBgRef.current && !prefersReduced) {
        const y = Math.min(window.scrollY, 900);
        const scale = 1.03 + (y / 900) * 0.08;
        heroBgRef.current.style.transform = `translate3d(0, ${y * 0.14}px, 0) scale(${scale})`;
      }

      const ep = computeSectionProgress(earthSectionRef.current);
      earthProgressRef.current = ep;
      const nextEarthBeat = earthBeatIndex(ep);
      setEarthBeat((prev) => (prev === nextEarthBeat ? prev : nextEarthBeat));

      const mp = computeSectionProgress(moonSectionRef.current);
      moonProgressRef.current = mp;
      const nextMoonBeat = fourStopBeatIndex(mp);
      setMoonBeat((prev) => (prev === nextMoonBeat ? prev : nextMoonBeat));

      saturnProgressRef.current = computeViewportProgress(saturnSectionRef.current);
    };

    updateProgress();
    window.addEventListener("scroll", updateProgress, { passive: true });
    window.addEventListener("resize", updateProgress, { passive: true });
    return () => {
      window.removeEventListener("scroll", updateProgress);
      window.removeEventListener("resize", updateProgress);
    };
  }, []);

  return (
    <div>
      {/* Acto 1: Hero general con la Vía Láctea real de la NASA */}
      <section className="relative flex min-h-[100svh] items-center justify-center overflow-hidden px-6 pt-28 pb-16">
        <div
          ref={heroBgRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 scale-105 opacity-60 will-change-transform"
        >
          <img
            src="/assets/textures/milkyway_svs_2k.webp"
            alt=""
            width={2048}
            height={1024}
            fetchPriority="high"
            decoding="async"
            className="h-full w-full object-cover object-center"
          />
        </div>

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(circle at 50% 44%, rgba(7,9,19,0.18) 0%, rgba(7,9,19,0.72) 72%, #070913 100%)",
          }}
        />

        <div className="relative z-10 mx-auto flex max-w-3xl flex-col items-center text-center">
          <h1 className="font-display text-4xl font-bold leading-[1.05] text-[var(--text-primary)] sm:text-6xl lg:text-7xl">
            Tu ventana al cielo nocturno
          </h1>
          <p className="mt-6 max-w-2xl text-balance text-base leading-relaxed text-[var(--text-secondary)] sm:text-lg">
            Revive el mapa de estrellas de una fecha especial, descubre la fase exacta de la Luna y recorre los astros en 3D.
          </p>
          <div className="mt-9">
            <a href="#cielo-lugar" className="btn-outline">
              <ArrowDown size={16} strokeWidth={1.85} aria-hidden="true" />
              <span>Explorar recorrido</span>
            </a>
          </div>
        </div>
      </section>

      {/* Acto 2: Bóveda celeste 360° y Tierra completa + acceso directo a Mapa estelar */}
      <section
        id="cielo-lugar"
        ref={earthSectionRef}
        aria-label="El cielo cambia según el lugar"
        className="relative h-[260svh] lg:h-[300svh]"
      >
        <div className="sticky top-0 flex h-[100svh] w-full items-center justify-center overflow-hidden px-6">
          <div className="pointer-events-none absolute inset-0">
            <PlanetViewer3D
              model={earthModel}
              mode="scrolly"
              scrollyPreset="earth-tour"
              scrollProgressRef={earthProgressRef}
              frameless
              heightClass="h-full"
            />
          </div>

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-56 lg:h-24"
            style={{
              background:
                "linear-gradient(to bottom, rgba(7,9,19,0.86) 0%, rgba(7,9,19,0.4) 55%, transparent 100%)",
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 hidden w-[42%] lg:block"
            style={{
              background:
                "radial-gradient(ellipse at 24% 50%, rgba(7,9,19,0.74) 0%, rgba(7,9,19,0.34) 52%, transparent 82%)",
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-20"
            style={{
              background:
                "linear-gradient(to top, rgba(7,9,19,0.88) 0%, transparent 100%)",
            }}
          />

          <div className="pointer-events-none relative z-10 mx-auto h-full w-full max-w-6xl">
            <div className="absolute top-20 right-4 left-4 mx-auto max-w-sm text-center lg:top-1/2 lg:right-auto lg:left-8 lg:mx-0 lg:max-w-sm lg:-translate-y-1/2 lg:text-left">
              <div className="grid">
                {EARTH_BEATS.map((beat, idx) => {
                  const isActive = idx === earthBeat;
                  return (
                    <div
                      key={beat.place}
                      aria-hidden={!isActive}
                      className="scrolly-beat col-start-1 row-start-1"
                      style={{
                        opacity: isActive ? 1 : 0,
                        transform: isActive
                          ? "translate3d(0, 0, 0)"
                          : "translate3d(0, 22px, 0)",
                      }}
                    >
                      <p className="font-telemetry text-xs font-medium text-[var(--accent-gold)]">
                        {beat.place}
                      </p>
                      <h2 className="font-display mt-1.5 text-[27px] font-bold leading-tight text-[var(--text-primary)] sm:mt-2 sm:text-4xl">
                        {beat.title}
                      </h2>
                      <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)] sm:mt-3 sm:text-base">
                        {beat.body}
                      </p>
                    </div>
                  );
                })}
              </div>

              <div className="pointer-events-auto mt-3.5 flex justify-center sm:mt-5 lg:justify-start">
                <Link href="/mapa" className="btn-gold text-sm" style={{ minHeight: "40px" }}>
                  <Sparkles size={16} strokeWidth={1.85} aria-hidden="true" />
                  <span>Crear mapa estelar</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Acto 3: Escena fijada de la Luna con 4 paradas + acceso directo a Carta lunar */}
      <section
        ref={moonSectionRef}
        aria-label="Fases de la Luna"
        className="relative h-[280svh]"
      >
        <div className="sticky top-0 flex h-[100svh] w-full items-center justify-center overflow-hidden px-6">
          <div className="pointer-events-none absolute inset-0">
            <PlanetViewer3D
              model={moonModel}
              mode="scrolly"
              scrollyPreset="moon-phases"
              scrollProgressRef={moonProgressRef}
              frameless
              heightClass="h-full"
            />
          </div>

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-64"
            style={{
              background:
                "linear-gradient(to top, rgba(7,9,19,0.96) 32%, rgba(7,9,19,0.48) 76%, transparent 100%)",
            }}
          />

          <div className="pointer-events-none relative z-10 mx-auto h-full w-full max-w-3xl">
            <div className="absolute right-0 bottom-9 left-0 mx-auto max-w-lg text-center">
              <div className="grid">
                {MOON_BEATS.map((beat, idx) => {
                  const isActive = idx === moonBeat;
                  return (
                    <div
                      key={beat.title}
                      aria-hidden={!isActive}
                      className="scrolly-beat col-start-1 row-start-1 self-end"
                      style={{
                        opacity: isActive ? 1 : 0,
                        transform: isActive
                          ? "translate3d(0, 0, 0)"
                          : "translate3d(0, 22px, 0)",
                      }}
                    >
                      <h2 className="font-display text-3xl font-bold text-[var(--text-primary)] sm:text-4xl">
                        {beat.title}
                      </h2>
                      <p className="mt-2.5 text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
                        {beat.body}
                      </p>
                    </div>
                  );
                })}
              </div>

              <div className="pointer-events-auto mt-6 flex justify-center">
                <Link href="/luna" className="btn-gold text-sm">
                  <Moon size={16} strokeWidth={1.85} aria-hidden="true" />
                  <span>Crear carta lunar</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Acto 4: Puerta hacia el explorador 3D (/espacio-3d) */}
      <section
        ref={saturnSectionRef}
        className="mx-auto flex max-w-5xl flex-col items-center justify-center px-6 pt-12 pb-20 text-center sm:pt-24 sm:pb-8"
      >
        <div className="w-full max-w-5xl">
          <PlanetViewer3D
            model={saturnModel}
            mode="scrolly"
            scrollyPreset="saturn-showcase"
            scrollProgressRef={saturnProgressRef}
            frameless
            heightClass="h-[320px] sm:h-[420px]"
          />
        </div>

        <h2 className="font-display mt-0 max-w-xl text-3xl font-bold text-[var(--text-primary)] sm:text-5xl">
          Explora el espacio en 3D
        </h2>
        <p className="mt-4 max-w-lg text-base text-[var(--text-secondary)]">
          Recorre de cerca la Luna, la Tierra, Saturno, Júpiter, Marte y el telescopio James Webb.
        </p>

        <div className="mt-8">
          <Link href="/espacio-3d" className="btn-gold text-sm">
            <Globe size={17} strokeWidth={1.85} aria-hidden="true" />
            <span>Ver los 6 modelos 3D</span>
          </Link>
        </div>
      </section>
    </div>
  );
}