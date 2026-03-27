"use client";

import { useEffect, useState, useMemo } from "react";
import dynamic from "next/dynamic";
import type { VehiclePosition, RealtimeUpdate } from "@/lib/types";

// Lazy-load the map to avoid SSR issues with Leaflet
const MapInner = dynamic(() => import("./train-map-inner"), { ssr: false });

interface RouteInfo {
  routeId: string;
  shortName: string;
  longName: string;
  color: string;
}

interface StopInfo {
  stopId: string;
  stopName: string;
  lat: number;
  lon: number;
}

interface TrainMapProps {
  vehicles: VehiclePosition[];
  trips: RealtimeUpdate[];
  routes: RouteInfo[];
}

export function TrainMap({ vehicles, trips, routes }: TrainMapProps) {
  const [stops, setStops] = useState<StopInfo[]>([]);
  const [shapes, setShapes] = useState<Record<string, { lat: number; lon: number }[]>>({});

  useEffect(() => {
    fetch("/data/metrolink/stops.json")
      .then((r) => r.json())
      .then(setStops)
      .catch(console.error);

    fetch("/data/metrolink/shapes.json")
      .then((r) => r.json())
      .then(setShapes)
      .catch(console.error);
  }, []);

  // Build route color lookup
  const routeColors = useMemo(() => {
    const map: Record<string, string> = {};
    for (const r of routes) {
      map[r.routeId] = `#${r.color}`;
    }
    return map;
  }, [routes]);

  // Build vehicle-to-route mapping from realtime trip updates
  const vehicleRoutes = useMemo(() => {
    const map: Record<string, string> = {};
    for (const t of trips) {
      if (t.tripId && t.routeId) {
        map[t.tripId] = t.routeId;
      }
    }
    return map;
  }, [trips]);

  return (
    <div className="rounded-md border overflow-hidden" style={{ height: 500 }}>
      <MapInner
        vehicles={vehicles}
        stops={stops}
        shapes={shapes}
        routeColors={routeColors}
        vehicleRoutes={vehicleRoutes}
        routes={routes}
      />
    </div>
  );
}
