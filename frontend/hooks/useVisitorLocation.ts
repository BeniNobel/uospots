"use client";

import { useEffect, useState } from "react";

export type VisitorLocation = {
  latitude: number;
  longitude: number;
};

export function useVisitorLocation(): VisitorLocation | null {
  const [location, setLocation] = useState<VisitorLocation | null>(null);

  useEffect(() => {
    if (!navigator.geolocation) return;

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocation({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
      },
      () => {
        // Keep the normal order if location is unavailable.
      },
      {
        enableHighAccuracy: false,
        timeout: 10_000,
        maximumAge: 5 * 60_000,
      },
    );
  }, []);

  return location;
}
