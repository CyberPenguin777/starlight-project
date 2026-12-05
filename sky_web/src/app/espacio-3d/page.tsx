import type { Metadata } from "next";
import { Suspense } from "react";
import { SolarGallery3D } from "@/components/SolarGallery3D";

export const metadata: Metadata = {
  title: "Espacio en 3D",
  description:
    "Explora la Luna, la Tierra, Saturno, Júpiter, Marte y el Telescopio Espacial James Webb en vistas 3D interactivas.",
};

export default function Espacio3DPage() {
  return (
    <div className="pt-20 pb-12">
      <Suspense
        fallback={
          <div className="mx-auto flex min-h-[60svh] max-w-6xl items-center justify-center px-6">
            <span className="font-telemetry text-xs text-[var(--text-muted)]">
              Cargando espacio 3D...
            </span>
          </div>
        }
      >
        <SolarGallery3D />
      </Suspense>
    </div>
  );
}
