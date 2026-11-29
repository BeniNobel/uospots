"use client";

import { useEffect, useMemo, useState } from "react";
import { getTodayView, type TodayView } from "../lib/availability";
import {
  getOttawaClock,
  isUniversityClosed,
  type OttawaClock,
} from "../lib/ottawaClock";
import type { TodayAvailability } from "../lib/types";
import { BuildingList } from "./BuildingList";
import ImportantNotes from "./ImportantNotes";
import CampusMap, { type MapBuilding } from "./CampusMap";
import { useWalkingOrder } from "../hooks/useWalkingOrder";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isTodayAvailability(value: unknown): value is TodayAvailability {
  if (!isRecord(value) || typeof value.date !== "string") return false;

  if (value.kind === "notice") {
    return (
      typeof value.reason === "string" &&
      ["weekend", "exam-period", "university-closed", "outside-term", "data-unavailable"].includes(
        value.reason,
      )
    );
  }

  if (
    value.kind !== "schedule" ||
    value.timeZone !== "America/Toronto" ||
    typeof value.sourceUpdatedAt !== "string" ||
    !Array.isArray(value.buildings)
  ) {
    return false;
  }

  return value.buildings.every(
    (building) =>
      isRecord(building) &&
      typeof building.code === "string" &&
      typeof building.name === "string" &&
      typeof building.latitude === "number" &&
      typeof building.longitude === "number" &&
      Array.isArray(building.rooms) &&
      building.rooms.every(
        (room: unknown) =>
          isRecord(room) &&
          typeof room.number === "string" &&
          Array.isArray(room.windows) &&
          room.windows.every(
            (window: unknown) =>
              isRecord(window) &&
              typeof window.start === "string" &&
              typeof window.end === "string",
          ),
      ),
  );
}

function viewMessage(view: TodayView): string {
  if (view.kind === "after-hours") {
    return "Data not available after 10:00 PM";
  }

  if (view.kind === "notice") {
    switch (view.reason) {
      case "weekend":
        return "Weekend availability unknown";
      case "exam-period":
        return "Exam availability unknown";
      case "university-closed":
        return "University closed";
      case "outside-term":
        return "Schedule unavailable";
      case "data-unavailable":
        return "Schedule data unavailable";
    }
  }

  return "";
}

export function UOSpotsApp() {
  const [clock, setClock] = useState<OttawaClock | null>(null);
  const [data, setData] = useState<TodayAvailability | null>(null);
  const [expandedBuildingCode, setExpandedBuildingCode] = useState<
    string | null
  >(null);

  useEffect(() => {
    const updateClock = () => setClock(getOttawaClock());

    updateClock();
    const timer = window.setInterval(updateClock, 30_000);

    // A background tab may miss timer updates, so check when it becomes visible.
    const onVisibilityChange = () => {
      if (!document.hidden) updateClock();
    };

    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, []);

  const date = clock?.date;
  const universityClosed = clock ? isUniversityClosed(clock) : false;
  const closureEnded = date === "2027-01-04" && !universityClosed;

  useEffect(() => {
    if (!date) return;

    const requestedDate = date;
    const controller = new AbortController();
    setData(null);
    setExpandedBuildingCode(null);

    async function loadToday() {
      try {
        const response = await fetch("/api/availability/today", {
          cache: "no-store",
          signal: controller.signal,
        });
        const result: unknown = await response.json();

        if (!isTodayAvailability(result) || result.date !== requestedDate) {
          throw new Error("Invalid daily availability response");
        }

        if (!controller.signal.aborted) {
          setData(result);
        }
      } catch (error) {
        if (controller.signal.aborted) return;

        console.error("Could not fetch today's availability", error);
        setData({
          kind: "notice",
          date: requestedDate,
          reason: "data-unavailable",
        });
      }
    }

    void loadToday();

    // An older request must not replace the response for the new date.
    return () => controller.abort();
  }, [date, closureEnded]);

  const view = useMemo((): TodayView | null => {
    if (!clock) return null;
    if (universityClosed) {
      return { kind: "notice", reason: "university-closed" };
    }
    return data ? getTodayView(data, clock) : null;
  }, [clock, data, universityClosed]);

  const visibleBuildings = view?.kind === "schedule" ? view.buildings : [];
  const orderedBuildings = useWalkingOrder(visibleBuildings);

  const mapBuildings: MapBuilding[] = useMemo(
    () =>
      visibleBuildings.map((building) => ({
        code: building.code,
        name: building.name,
        latitude: building.latitude,
        longitude: building.longitude,
        status: building.status,
      })),
    [visibleBuildings],
  );

  const toggleBuilding = (code: string) => {
    setExpandedBuildingCode((current) => (current === code ? null : code));
  };

  function selectBuilding(code: string) {
    setExpandedBuildingCode(code);

    requestAnimationFrame(() => {
      const list = document.querySelector<HTMLElement>(".uospots-app__list");
      const header = list?.querySelector<HTMLElement>(".uospots-app__header");
      const building = document.getElementById(
        `building-${code.toLowerCase()}`,
      );
      if (!list || !building) return;

      const stickyHeaderHeight =
        header && getComputedStyle(header).position === "sticky"
          ? header.getBoundingClientRect().height
          : 0;

      list.scrollTo({
        top:
          list.scrollTop +
          building.getBoundingClientRect().top -
          list.getBoundingClientRect().top -
          stickyHeaderHeight,
        behavior: "smooth",
      });
    });
  }

  return (
    <main className="uospots-app">
      <div className="uospots-app__content">
        <CampusMap
          buildings={mapBuildings}
          selectedBuildingCode={expandedBuildingCode}
          onSelectBuilding={selectBuilding}
        />

        <div className="uospots-app__list">
          <header className="uospots-app__header">
            <h1 className="uospots-app__wordmark">
              <span>uO</span>Spots
            </h1>

            <ImportantNotes />
          </header>

          {!view || view.kind === "new-day" ? (
            <p className="sr-only" role="status">
              Loading availability
            </p>
          ) : view.kind === "schedule" ? (
            <BuildingList
              buildings={orderedBuildings}
              expandedBuildingCode={expandedBuildingCode}
              onToggleBuilding={toggleBuilding}
            />
          ) : (
            <p className="uospots-app__message" role="status">
              {viewMessage(view)}
            </p>
          )}
        </div>
      </div>
    </main>
  );
}
