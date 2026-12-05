import type { Metadata } from "next";
import { Github, Instagram } from "lucide-react";
import { TikTokIcon } from "@/components/TikTokIcon";

export const metadata: Metadata = {
  title: "Acerca de Starlight",
  description:
    "Conoce la historia de Starlight Project, creado por Pedro Cauich (CyberPenguin) para compartir la astronomía de forma visual y sencilla.",
};

const SOURCES = [
  {
    name: "Catálogo Hipparcos (ESA)",
    detail:
      "Posición, brillo y color real de más de ocho mil estrellas visibles a simple vista, publicados por la Agencia Espacial Europea.",
  },
  {
    name: "Modelos planetarios VSOP87 y ELP",
    detail:
      "Posición del Sol, los planetas y las ocho fases de la Luna para cualquier fecha y lugar, con precisión verificada frente a las efemérides de la NASA JPL.",
  },
  {
    name: "Mapa de la Vía Láctea (NASA SVS)",
    detail:
      "Cartografía real de nuestra galaxia orientada según el cielo del día, la hora y la ubicación que elijas.",
  },
  {
    name: "Unión Astronómica Internacional y NASA 3D",
    detail:
      "Trazos oficiales de las ochenta y ocho constelaciones del cielo y modelos tridimensionales de planetas, la Luna y el telescopio James Webb.",
  },
];

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl px-6 pt-32 pb-20 text-center">
      <div className="space-y-5">
        <h1 className="font-display text-4xl font-bold text-[var(--text-primary)] sm:text-5xl">
          Acerca de Starlight
        </h1>
        <p className="mx-auto max-w-2xl text-balance text-base leading-relaxed text-[var(--text-secondary)]">
          Starlight nació para que cualquier persona pueda volver a mirar el cielo de una noche
          especial, descubrir qué constelaciones brillaban sobre su ciudad o explorar de cerca
          los planetas y la Luna.
        </p>
        <p className="mx-auto max-w-2xl text-balance text-base leading-relaxed text-[var(--text-secondary)]">
          Creado por <strong className="font-semibold text-[var(--text-primary)]">Pedro Cauich (CyberPenguin)</strong>,
          programador neurodivergente apasionado por la astronomía y la divulgación visual del
          universo.
        </p>

        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <a
            href="https://github.com/CyberPenguin777/"
            target="_blank"
            rel="noopener noreferrer"
            className="btn-outline text-xs"
          >
            <Github size={15} strokeWidth={1.85} aria-hidden="true" />
            <span>GitHub</span>
          </a>
          <a
            href="https://www.instagram.com/cyberpenguin777/"
            target="_blank"
            rel="noopener noreferrer"
            className="btn-outline text-xs"
          >
            <Instagram size={15} strokeWidth={1.85} aria-hidden="true" />
            <span>Instagram</span>
          </a>
          <a
            href="https://www.tiktok.com/@cyber_penguin777"
            target="_blank"
            rel="noopener noreferrer"
            className="btn-outline text-xs"
          >
            <TikTokIcon size={15} />
            <span>TikTok</span>
          </a>
        </div>
      </div>

      <section aria-labelledby="heading-fuentes" className="mt-16">
        <h2
          id="heading-fuentes"
          className="font-display text-2xl font-bold text-[var(--text-primary)] sm:text-3xl"
        >
          ¿De dónde vienen los datos del cielo?
        </h2>

        <div className="mt-7 grid grid-cols-1 gap-5 sm:grid-cols-2">
          {SOURCES.map((source) => (
            <article
              key={source.name}
              className="rounded-[20px] bg-[var(--bg-surface)] p-6 text-center"
            >
              <h3 className="font-display text-lg font-semibold text-[var(--text-primary)] text-balance">
                {source.name}
              </h3>
              <p className="mt-2.5 text-balance text-sm leading-relaxed text-[var(--text-secondary)]">
                {source.detail}
              </p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
