export type OttawaDate = string;
export type OttawaTime = string;

export type OpenWindow = {
  start: OttawaTime;
  end: OttawaTime;
};

export type RoomAvailability = {
  // Keep room numbers like "004" as strings.
  number: string;
  windows: OpenWindow[];
};

export type BuildingAvailability = {
  code: string;
  name: string;
  latitude: number;
  longitude: number;
  rooms: RoomAvailability[];
};

export type AvailabilityNoticeReason =
  | "weekend"
  | "exam-period"
  | "university-closed"
  | "outside-term"
  | "data-unavailable";

export type ScheduleResponse = {
  kind: "schedule";
  date: OttawaDate;
  timeZone: "America/Toronto";
  sourceUpdatedAt: string;
  buildings: BuildingAvailability[];
};

export type NoticeResponse = {
  kind: "notice";
  date: OttawaDate;
  reason: AvailabilityNoticeReason;
};

export type TodayAvailability = ScheduleResponse | NoticeResponse;
