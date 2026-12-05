import { NextResponse } from "next/server";
import { checkRateLimit, extractClientIp } from "@/lib/server/rateLimit";
import { computeSky, SkyValidationError } from "@/lib/server/skyEngine";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const ip = extractClientIp(request);
  const limit = checkRateLimit(`sky:${ip}`, 20);
  if (!limit.allowed) {
    return NextResponse.json(
      { detail: "Has enviado demasiadas solicitudes. Intenta de nuevo en un momento." },
      {
        status: 429,
        headers: {
          "Retry-After": String(limit.retryAfterSec),
          "X-Content-Type-Options": "nosniff",
        },
      }
    );
  }

  const contentLength = Number(request.headers.get("content-length") || 0);
  if (Number.isFinite(contentLength) && contentLength > 2048) {
    return NextResponse.json(
      { detail: "La solicitud excede el tamaño permitido." },
      { status: 413, headers: { "X-Content-Type-Options": "nosniff" } }
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { detail: "El cuerpo de la solicitud debe ser JSON válido." },
      { status: 400 }
    );
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ detail: "Parámetros inválidos." }, { status: 400 });
  }

  const lat = typeof body.lat === "number" ? body.lat : Number(body.lat);
  const lon = typeof body.lon === "number" ? body.lon : Number(body.lon);
  const datetime_utc =
    typeof body.datetime_utc === "string" && body.datetime_utc.length <= 40
      ? body.datetime_utc
      : null;
  const local_datetime =
    typeof body.local_datetime === "string" && body.local_datetime.length <= 40
      ? body.local_datetime
      : null;
  const mag_limit = body.mag_limit === undefined ? 6.0 : Number(body.mag_limit);
  const include_below_horizon = Boolean(body.include_below_horizon);

  try {
    const sky = computeSky({
      lat,
      lon,
      datetime_utc,
      local_datetime,
      mag_limit,
      include_below_horizon,
    });

    return NextResponse.json(sky, {
      status: 200,
      headers: {
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (err) {
    if (err instanceof SkyValidationError) {
      return NextResponse.json(
        { detail: err.message },
        { status: 400, headers: { "X-Content-Type-Options": "nosniff" } }
      );
    }

    console.error("Error inesperado en /api/v1/sky:", err);
    return NextResponse.json(
      { detail: "No fue posible calcular el mapa estelar en este momento." },
      { status: 500, headers: { "X-Content-Type-Options": "nosniff" } }
    );
  }
}
