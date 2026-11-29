import type { OpenWindow, OttawaTime } from "./types";

export function formatTime(time: OttawaTime): string {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(time);

  if (!match) {
    throw new Error(`Invalid time: ${time}`);
  }

  const hour = Number(match[1]);
  const minute = match[2];
  const displayHour = hour % 12 || 12;
  const period = hour < 12 ? "AM" : "PM";

  return `${displayHour}:${minute} ${period}`;
}

export function formatWindow(window: OpenWindow): string {
  return `${formatTime(window.start)} - ${formatTime(window.end)}`;
}

export function formatSourceUpdatedAt(timestamp: string): string {
  const date = new Date(timestamp);

  if (Number.isNaN(date.getTime())) {
    throw new Error(`Invalid update time: ${timestamp}`);
  }

  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Toronto",
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(date);
}
