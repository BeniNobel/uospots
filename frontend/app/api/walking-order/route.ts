import { env } from "cloudflare:workers";

export const dynamic = "force-dynamic";

type RoutingBindings = {
  ROUTING_SERVICE?: { fetch: typeof fetch };
  ROUTING_SERVICE_URL?: string;
  ROUTING_SERVICE_TOKEN?: string;
};

function send(data: unknown, status = 200): Response {
  return Response.json(data, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

function unavailable(): Response {
  return send({ kind: "unavailable", reason: "route-unavailable" });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export async function POST(request: Request): Promise<Response> {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return send({ error: "Invalid JSON" }, 400);
  }

  if (!isRecord(body)) {
    return send({ error: "Coordinates are required" }, 400);
  }

  const { latitude, longitude } = body;

  if (
    typeof latitude !== "number" ||
    typeof longitude !== "number" ||
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180
  ) {
    return send({ error: "Invalid coordinates" }, 400);
  }

  const bindings = env as unknown as RoutingBindings;

  if (
    !bindings.ROUTING_SERVICE ||
    !bindings.ROUTING_SERVICE_URL ||
    !bindings.ROUTING_SERVICE_TOKEN
  ) {
    return unavailable();
  }

  try {
    const response = await bindings.ROUTING_SERVICE.fetch(
      `${bindings.ROUTING_SERVICE_URL.replace(/\/$/, "")}/route`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${bindings.ROUTING_SERVICE_TOKEN}`,
        },
        body: JSON.stringify({ latitude, longitude }),
        signal: AbortSignal.timeout(5_000),
        cache: "no-store",
      },
    );

    if (!response.ok) return unavailable();

    const result: unknown = await response.json();

    if (!isRecord(result)) return unavailable();

    if (result.kind === "unavailable") {
      return unavailable();
    }

    if (result.kind !== "routed" || !isRecord(result.distancesMeters)) {
      return unavailable();
    }

    const distancesMeters: Record<string, number> = {};

    for (const [code, distance] of Object.entries(result.distancesMeters)) {
      if (
        /^[A-Z0-9]{2,5}$/.test(code) &&
        typeof distance === "number" &&
        Number.isFinite(distance) &&
        distance >= 0
      ) {
        distancesMeters[code] = distance;
      }
    }

    if (Object.keys(distancesMeters).length === 0) {
      return unavailable();
    }

    return send({ kind: "routed", distancesMeters });
  } catch {
    return unavailable();
  }
}
