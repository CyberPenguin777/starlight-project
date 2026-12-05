import { NextResponse } from "next/server";
import { checkRateLimit, extractClientIp } from "@/lib/server/rateLimit";
import type { GeocodeResult } from "@/lib/types";

export const runtime = "nodejs";

const geocodeCache = new Map<string, GeocodeResult[]>();
const MAX_CACHE_ENTRIES = 256;

export async function GET(request: Request) {
  const ip = extractClientIp(request);
  const limit = checkRateLimit(`geocode:${ip}`, 15);
  if (!limit.allowed) {
    return NextResponse.json(
      { detail: "Demasiadas búsquedas seguidas. Espera unos segundos." },
      {
        status: 429,
        headers: {
          "Retry-After": String(limit.retryAfterSec),
          "X-Content-Type-Options": "nosniff",
        },
      }
    );
  }

  const { searchParams } = new URL(request.url);
  const rawQuery = searchParams.get("q") || "";
  const normalized = rawQuery.trim().toLowerCase().replace(/\s+/g, " ");

  if (normalized.length < 2 || normalized.length > 120) {
    return NextResponse.json(
      { detail: "Escribe entre 2 y 120 caracteres para buscar una ubicación." },
      { status: 400, headers: { "X-Content-Type-Options": "nosniff" } }
    );
  }

  const cached = geocodeCache.get(normalized);
  if (cached) {
    return NextResponse.json(cached, {
      status: 200,
      headers: {
        "Cache-Control": "public, max-age=3600",
        "X-Content-Type-Options": "nosniff",
      },
    });
  }

  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.searchParams.set("format", "json");
  url.searchParams.set("limit", "5");
  url.searchParams.set("q", normalized);

  try {
    const upstream = await fetch(url.toString(), {
      headers: {
        "User-Agent": "StarlightProject/3.0 (https://github.com/CyberPenguin777)",
        "Accept-Language": "es,en;q=0.8",
      },
      signal: AbortSignal.timeout(8000),
    });

    if (!upstream.ok) {
      throw new Error(`Nominatim HTTP ${upstream.status}`);
    }

    const payload = (await upstream.json()) as {
      display_name?: unknown;
      lat?: unknown;
      lon?: unknown;
    }[];

    const results: GeocodeResult[] = [];
    for (const item of payload) {
      const lat = Number(item.lat);
      const lon = Number(item.lon);
      if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
      results.push({
        display_name: String(item.display_name ?? ""),
        lat: Math.round(lat * 100_000) / 100_000,
        lon: Math.round(lon * 100_000) / 100_000,
      });
    }

    if (geocodeCache.size >= MAX_CACHE_ENTRIES) {
      const oldestKey = geocodeCache.keys().next().value;
      if (oldestKey) geocodeCache.delete(oldestKey);
    }
    geocodeCache.set(normalized, results);

    return NextResponse.json(results, {
      status: 200,
      headers: {
        "Cache-Control": "public, max-age=3600",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (err) {
    console.warn("Error consultando Nominatim:", err);
    return NextResponse.json(
      { detail: "El servicio de búsqueda de ubicaciones no está disponible temporalmente." },
      { status: 503, headers: { "X-Content-Type-Options": "nosniff" } }
    );
  }
}
