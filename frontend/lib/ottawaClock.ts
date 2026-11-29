import type { OttawaDate } from "./types";

export type OttawaClock = {
  date: OttawaDate;
  minutes: number;
};

export function isUniversityClosed(clock: OttawaClock): boolean {
  if (clock.date === "2026-12-22") return clock.minutes >= 17 * 60;
  if (clock.date === "2027-01-04") return clock.minutes < 8 * 60 + 45;
  return clock.date > "2026-12-22" && clock.date < "2027-01-04";
}

export function getOttawaClock(now = new Date()): OttawaClock {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "America/Toronto",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);

  const value = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value;

  const year = value("year");
  const month = value("month");
  const day = value("day");
  const hour = value("hour");
  const minute = value("minute");

  if (!year || !month || !day || !hour || !minute) {
    throw new Error("Could not read the Ottawa clock");
  }

  return {
    date: `${year}-${month}-${day}`,
    minutes: Number(hour) * 60 + Number(minute),
  };
}
