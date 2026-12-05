import type { Metadata } from "next";
import { StarMapStudio } from "@/components/StarMapStudio";
import { computeSky } from "@/lib/server/skyEngine";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Mapa estelar",
  description:
    "Crea tu mapa estelar personalizado para cualquier fecha y lugar del mundo.",
};

function getTonightString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}T21:00`;
}

export default function MapaPage() {
  const initialDatetime = getTonightString();
  const initialSky = computeSky({
    lat: 20.689,
    lon: -88.201,
    local_datetime: initialDatetime,
    mag_limit: 6.0,
    include_below_horizon: false,
  });

  return (
    <div className="pt-20 pb-8">
      <StarMapStudio
        mode="sky"
        initialSky={initialSky}
        initialDatetime={initialDatetime}
      />
    </div>
  );
}
