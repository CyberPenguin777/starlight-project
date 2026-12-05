import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function GET() {
  return NextResponse.json(
    {
      star_catalog: "Hipparcos (I/239/hip_main, Vmag <= 6.5)",
      constellations: "IAU 88 constellations",
      ephemeris: "Astronomy Engine (VSOP87/ELP)",
      milky_way: {
        source: "NASA SVS #4851 Deep Star Maps 2020",
        available: true,
        texture_1k: "/assets/textures/milkyway_svs_1k.webp",
        texture_2k: "/assets/textures/milkyway_svs_2k.webp",
      },
    },
    {
      status: 200,
      headers: {
        "Cache-Control": "public, max-age=3600",
        "X-Content-Type-Options": "nosniff",
      },
    }
  );
}
