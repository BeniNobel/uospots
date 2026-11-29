import { env } from "cloudflare:workers";
import type { OpenWindow, OttawaDate, NoticeResponse } from "../types";
import { getOttawaClock, isUniversityClosed } from "../ottawaClock";

const OBJECT_KEY = "fall-2026/mvp-reviewed-availability.json";

type ExportRoom = {
  building: string;
  room: string;
};

type ExportWindow = ExportRoom & {
  date: string;
  available_from: string;
  available_until: string;
};

type PreparedExport = {
  metadata: {
    source_updated: string;
    course_dates: {
      from: string;
      through: string;
    };
    exam_period: {
      from: string;
      through: string;
    };
  };
  rooms: ExportRoom[];
  windows: ExportWindow[];
};

export type LoadedRoom = {
  building: string;
  number: string;
  windows: OpenWindow[];
};

export type LoadedToday =
  | NoticeResponse
  | {
      kind: "schedule";
      date: OttawaDate;
      sourceUpdatedAt: string;
      rooms: LoadedRoom[];
    };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isPreparedExport(value: unknown): value is PreparedExport {
  // Check the R2 data before using it as a schedule.
  if (!isRecord(value) || !isRecord(value.metadata)) return false;

  const { metadata, rooms, windows } = value;

  if (!isRecord(metadata.course_dates) || !isRecord(metadata.exam_period)) {
    return false;
  }

  return (
    typeof metadata.source_updated === "string" &&
    typeof metadata.course_dates.from === "string" &&
    typeof metadata.course_dates.through === "string" &&
    typeof metadata.exam_period.from === "string" &&
    typeof metadata.exam_period.through === "string" &&
    Array.isArray(rooms) &&
    rooms.every(
      (room) =>
        isRecord(room) &&
        typeof room.building === "string" &&
        typeof room.room === "string",
    ) &&
    Array.isArray(windows) &&
    windows.every(
      (window) =>
        isRecord(window) &&
        typeof window.date === "string" &&
        typeof window.building === "string" &&
        typeof window.room === "string" &&
        typeof window.available_from === "string" &&
        typeof window.available_until === "string",
    )
  );
}

function isWeekend(date: OttawaDate): boolean {
  const day = new Date(`${date}T12:00:00Z`).getUTCDay();
  return day === 0 || day === 6;
}

function notice(
  date: OttawaDate,
  reason: NoticeResponse["reason"],
): NoticeResponse {
  return { kind: "notice", date, reason };
}

export async function loadTodayAvailability(
  now = new Date(),
): Promise<LoadedToday> {
  const clock = getOttawaClock(now);
  const date = clock.date;

  if (isUniversityClosed(clock)) {
    return notice(date, "university-closed");
  }

  try {
    const object = await env.AVAILABILITY_BUCKET.get(OBJECT_KEY);
    if (!object) return notice(date, "data-unavailable");

    const data: unknown = await object.json();
    if (!isPreparedExport(data)) {
      return notice(date, "data-unavailable");
    }

    const { metadata } = data;

    if (
      date >= metadata.exam_period.from &&
      date <= metadata.exam_period.through
    ) {
      return notice(date, "exam-period");
    }

    if (isWeekend(date)) {
      return notice(date, "weekend");
    }

    if (
      date < metadata.course_dates.from ||
      date > metadata.course_dates.through
    ) {
      return notice(date, "outside-term");
    }

    const includedRooms = new Set(
      data.rooms.map((room) => `${room.building}\0${room.room}`),
    );
    const rooms = new Map<string, LoadedRoom>();

    for (const window of data.windows) {
      if (window.date !== date) continue;

      const key = `${window.building}\0${window.room}`;

      // A window cannot add a room that was excluded from the prepared list.
      if (!includedRooms.has(key)) continue;

      let room = rooms.get(key);

      if (!room) {
        room = {
          building: window.building,
          number: window.room,
          windows: [],
        };
        rooms.set(key, room);
      }

      room.windows.push({
        start: window.available_from,
        end: window.available_until,
      });
    }

    return {
      kind: "schedule",
      date,
      sourceUpdatedAt: metadata.source_updated,
      rooms: [...rooms.values()],
    };
  } catch (error) {
    console.error("Could not load today's availability", error);
    return notice(date, "data-unavailable");
  }
}
