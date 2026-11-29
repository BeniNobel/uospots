"use client";

import { useEffect, useMemo, useState } from "react";
import { useVisitorLocation } from "./useVisitorLocation";

type RouteResult =
  | {
      kind: "routed";
      distancesMeters: Record<string, number>;
    }
  | {
      kind: "unavailable";
      reason: string;
    };

export function useWalkingOrder<T extends { code: string }>(
  buildings: T[],
): T[] {
  const location = useVisitorLocation();
  const [distances, setDistances] = useState<Record<string, number> | null>(
    null,
  );

  useEffect(() => {
    if (!location) return;

    const controller = new AbortController();

    fetch("/api/walking-order", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(location),
      signal: controller.signal,
      cache: "no-store",
    })
      .then((response) => {
        if (!response.ok) throw new Error("Route request failed");
        return response.json() as Promise<RouteResult>;
      })
      .then((result) => {
        if (!controller.signal.aborted) {
          setDistances(
            result.kind === "routed" ? result.distancesMeters : null,
          );
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setDistances(null);
      });

    return () => controller.abort();
  }, [location]);

  return useMemo(() => {
    if (!distances) return buildings;

    return buildings
      .map((building, index) => ({ building, index }))
      .sort((first, second) => {
        const firstDistance = distances[first.building.code] ?? Infinity;
        const secondDistance = distances[second.building.code] ?? Infinity;

        return firstDistance - secondDistance || first.index - second.index;
      })
      .map(({ building }) => building);
  }, [buildings, distances]);
}
