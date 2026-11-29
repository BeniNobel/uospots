"use client";

import { useEffect, useRef, useState } from "react";
import * as mapboxgl from "mapbox-gl/esm";
import { MAP_LABELS } from "../lib/mapLabels";
import StatusLegend from "./StatusLegend";

export type MapBuilding = {
  code: string;
  name: string;
  latitude: number;
  longitude: number;
  status: "available" | "upcoming" | "unavailable";
};

type CampusMapProps = {
  buildings: MapBuilding[];
  selectedBuildingCode: string | null;
  onSelectBuilding: (code: string) => void;
};

const STATUS_LABELS = {
  available: "open now",
  upcoming: "opening soon",
  unavailable: "unavailable",
};

export default function CampusMap({
  buildings,
  selectedBuildingCode,
  onSelectBuilding,
}: CampusMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const markersRef = useRef<mapboxgl.Marker[]>([]);
  const onSelectRef = useRef(onSelectBuilding);
  const [mapState, setMapState] = useState<"loading" | "ready" | "error">("loading");
  const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
  const selectedBuilding = buildings.find(
    (building) => building.code === selectedBuildingCode,
  );
  const selectedLongitude = selectedBuilding?.longitude;
  const selectedLatitude = selectedBuilding?.latitude;

  useEffect(() => {
    onSelectRef.current = onSelectBuilding;
  }, [onSelectBuilding]);

  useEffect(() => {
    if (!containerRef.current || !token) return;

    let map: mapboxgl.Map;
    try {
      map = new mapboxgl.Map({
        accessToken: token,
        container: containerRef.current,
        style: "mapbox://styles/beninobel/cmwsd1b7m01h801rwgbt8b7nm",
        center: [-75.6827, 45.4231],
        zoom: 16.25,
        pitch: 52,
        bearing: 0,
      });
    } catch (error) {
      console.error("Could not initialize the campus map", error);
      setMapState("error");
      return;
    }

    mapRef.current = map;
    map.on("style.load", () => {
      map.addSource("uospots-building-labels", {
        type: "geojson",
        data: {
          type: "FeatureCollection",
          features: MAP_LABELS.map((label) => ({
            type: "Feature",
            properties: { code: label.code, name: label.name },
            geometry: { type: "Point", coordinates: label.coordinates },
          })),
        },
      });
      map.addLayer({
        id: "uospots-building-labels",
        type: "symbol",
        slot: "top",
        source: "uospots-building-labels",
        minzoom: 16,
        layout: {
          "text-field": ["get", "name"],
          "text-font": ["DIN Pro Medium"],
          "text-size": 12,
          "text-max-width": 10,
        },
        paint: {
          "text-color": "#999999",
          "text-halo-color": "#000000",
          "text-halo-width": 0.5,
          "text-halo-blur": 0.5,
        },
      });
    });
    const timeout = window.setTimeout(() => setMapState("error"), 12_000);
    map.once("load", () => {
      window.clearTimeout(timeout);
      setMapState("ready");
    });

    const resizeObserver = new ResizeObserver(() => map.resize());
    resizeObserver.observe(containerRef.current);

    return () => {
      window.clearTimeout(timeout);
      resizeObserver.disconnect();
      map.remove();
      mapRef.current = null;
    };
  }, [token]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    markersRef.current.forEach((marker) => marker.remove());

    markersRef.current = buildings.map((building) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = `campus-marker campus-marker--${building.status}`;
      button.setAttribute(
        "aria-label",
        `${building.code} - ${building.name}: ${STATUS_LABELS[building.status]}`,
      );
      button.setAttribute("data-building-code", building.code);
      button.title = `${building.code} - ${building.name}`;

      button.addEventListener("click", () => {
        onSelectRef.current(building.code);
      });

      const marker = new mapboxgl.Marker({ element: button })
        .setLngLat([building.longitude, building.latitude])
        .addTo(map);
      button.setAttribute("role", "button");
      return marker;
    });

    return () => {
      markersRef.current.forEach((marker) => marker.remove());
      markersRef.current = [];
    };
  }, [buildings]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || selectedLongitude === undefined || selectedLatitude === undefined) return;

    map.flyTo({
      center: [selectedLongitude, selectedLatitude],
      zoom: Math.max(map.getZoom(), 17),
      duration: 1000,
      essential: true,
    });
  }, [selectedBuildingCode, selectedLongitude, selectedLatitude]);

  if (!token) {
    return (
      <div className="campus-map campus-map--missing-token">
        Map unavailable: add a public Mapbox token.
      </div>
    );
  }

  return (
    <section className="campus-map" aria-label="uOttawa campus map">
      <div ref={containerRef} className="campus-map__canvas" />
      {mapState === "loading" && (
        <div className="campus-map__loading" role="status" aria-live="polite">
          <div className="campus-map__loading-content">
            <div className="campus-map__loading-track" aria-hidden="true">
              <span />
            </div>
            <span>Loading map…</span>
          </div>
        </div>
      )}
      {mapState === "error" && (
        <div className="campus-map__loading" role="alert">Map unavailable</div>
      )}
      {mapState === "ready" && (
        <div className="campus-map__legend">
          <StatusLegend />
        </div>
      )}
    </section>
  );
}
