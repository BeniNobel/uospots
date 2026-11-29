import { env } from "cloudflare:workers";
import { loadTodayAvailability } from "../../../../lib/server/loadTodayAvailability";
import type {
  BuildingAvailability,
  NoticeResponse,
  RoomAvailability,
  TodayAvailability,
} from "../../../../lib/types";

export const dynamic = "force-dynamic";

const CATALOG_KEY = "fall-2026/walking-buildings.json";

type CatalogBuilding = {
  code: string;
  name: string;
  map_center: {
    lat: number;
    lon: number;
  };
};

type BuildingCatalog = {
  buildings: CatalogBuilding[];
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isBuildingCatalog(value: unknown): value is BuildingCatalog {
  return (
    isRecord(value) &&
    Array.isArray(value.buildings) &&
    value.buildings.every(
      (building) =>
        isRecord(building) &&
        typeof building.code === "string" &&
        typeof building.name === "string" &&
        isRecord(building.map_center) &&
        typeof building.map_center.lat === "number" &&
        typeof building.map_center.lon === "number" &&
        Number.isFinite(building.map_center.lat) &&
        Number.isFinite(building.map_center.lon),
    )
  );
}

function unavailable(date: string): NoticeResponse {
  return {
    kind: "notice",
    date,
    reason: "data-unavailable",
  };
}

function send(data: TodayAvailability, status = 200): Response {
  return Response.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store",
    },
  });
}

export async function GET(): Promise<Response> {
  const today = await loadTodayAvailability();

  if (today.kind === "notice") {
    return send(today, today.reason === "data-unavailable" ? 503 : 200);
  }

  try {
    const object = await env.AVAILABILITY_BUCKET.get(CATALOG_KEY);
    if (!object) return send(unavailable(today.date), 503);

    const rawCatalog: unknown = await object.json();
    if (!isBuildingCatalog(rawCatalog)) {
      return send(unavailable(today.date), 503);
    }

    const catalog = new Map(
      rawCatalog.buildings.map((building) => [building.code, building]),
    );
    const roomsByBuilding = new Map<string, RoomAvailability[]>();

    for (const room of today.rooms) {
      if (!roomsByBuilding.has(room.building)) {
        roomsByBuilding.set(room.building, []);
      }

      roomsByBuilding.get(room.building)!.push({
        number: room.number,
        windows: room.windows,
      });
    }

    const buildings: BuildingAvailability[] = [];

    for (const [code, rooms] of roomsByBuilding) {
      const building = catalog.get(code);

      // Do not show a room on the map if its building has no map location.
      if (!building) return send(unavailable(today.date), 503);

      const codeSuffix = ` (${code})`;
      const name = code === "LEE"
        ? "200 Lees"
        : building.name.endsWith(codeSuffix)
          ? building.name.slice(0, -codeSuffix.length)
          : building.name;

      rooms.sort((a, b) =>
        a.number.localeCompare(b.number, undefined, { numeric: true }),
      );

      buildings.push({
        code,
        name,
        latitude: building.map_center.lat,
        longitude: building.map_center.lon,
        rooms,
      });
    }

    buildings.sort((a, b) => a.code.localeCompare(b.code));

    return send({
      kind: "schedule",
      date: today.date,
      timeZone: "America/Toronto",
      sourceUpdatedAt: today.sourceUpdatedAt,
      buildings,
    });
  } catch (error) {
    console.error("Could not load the building catalog", error);
    return send(unavailable(today.date), 503);
  }
}
