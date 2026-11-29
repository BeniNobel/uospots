import type {
  AvailabilityNoticeReason,
  BuildingAvailability,
  OpenWindow,
  RoomAvailability,
  TodayAvailability,
} from "./types";
import { isUniversityClosed, type OttawaClock } from "./ottawaClock";

export type RoomStatus = "available" | "upcoming" | "unavailable";

export type RoomView = RoomAvailability & {
  status: RoomStatus;
};

export type BuildingView = Omit<BuildingAvailability, "rooms"> & {
  status: RoomStatus;
  rooms: RoomView[];
};

export type TodayView =
  | { kind: "notice"; reason: AvailabilityNoticeReason }
  | { kind: "new-day" }
  | { kind: "after-hours" }
  | { kind: "schedule"; buildings: BuildingView[] };

const UPCOMING_MINUTES = 20;
const DISPLAY_END = 22 * 60;

function timeToMinutes(time: string): number {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(time);

  if (!match) {
    throw new Error(`Invalid time: ${time}`);
  }

  return Number(match[1]) * 60 + Number(match[2]);
}

function remainingWindows(windows: OpenWindow[], now: number): OpenWindow[] {
  // A window disappears as soon as its end time is reached.
  return windows
    .filter((window) => timeToMinutes(window.end) > now)
    .sort((a, b) => timeToMinutes(a.start) - timeToMinutes(b.start));
}

export function getRoomView(
  room: RoomAvailability,
  now: number,
): RoomView | null {
  const windows = remainingWindows(room.windows, now);
  if (windows.length === 0) return null;

  const current = windows.find(
    (window) =>
      timeToMinutes(window.start) <= now && now < timeToMinutes(window.end),
  );

  if (current) {
    return { ...room, windows, status: "available" };
  }

  const minutesUntilNext = timeToMinutes(windows[0].start) - now;

  // At exactly 20 minutes, the room is still unavailable.
  const status: RoomStatus =
    minutesUntilNext < UPCOMING_MINUTES ? "upcoming" : "unavailable";

  return { ...room, windows, status };
}

export function getBuildingView(
  building: BuildingAvailability,
  now: number,
): BuildingView | null {
  const rooms = building.rooms
    .map((room) => getRoomView(room, now))
    .filter((room): room is RoomView => room !== null);

  if (rooms.length === 0) return null;

  let status: RoomStatus = "unavailable";

  if (rooms.some((room) => room.status === "available")) {
    status = "available";
  } else if (rooms.some((room) => room.status === "upcoming")) {
    status = "upcoming";
  }

  return { ...building, rooms, status };
}

export function getTodayView(
  data: TodayAvailability,
  clock: OttawaClock,
): TodayView {
  // Do not show yesterday's rooms while the new day's data loads.
  if (data.date !== clock.date) {
    return { kind: "new-day" };
  }

  if (isUniversityClosed(clock)) {
    return { kind: "notice", reason: "university-closed" };
  }

  if (data.kind === "notice" && data.reason === "university-closed") {
    return { kind: "new-day" };
  }

  if (data.kind === "notice") {
    return { kind: "notice", reason: data.reason };
  }

  if (clock.minutes >= DISPLAY_END) {
    return { kind: "after-hours" };
  }

  const buildings = data.buildings
    .map((building) => getBuildingView(building, clock.minutes))
    .filter((building): building is BuildingView => building !== null);

  return { kind: "schedule", buildings };
}
