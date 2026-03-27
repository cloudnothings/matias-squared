"use client";

import { MapContainer, TileLayer, Marker, Popup, Polyline, CircleMarker, Tooltip } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { VehiclePosition } from "@/lib/types";

interface StopInfo {
  stopId: string;
  stopName: string;
  lat: number;
  lon: number;
}

interface RouteInfo {
  routeId: string;
  shortName: string;
  longName: string;
  color: string;
}

interface TrainMapInnerProps {
  vehicles: VehiclePosition[];
  stops: StopInfo[];
  shapes: Record<string, { lat: number; lon: number }[]>;
  routeColors: Record<string, string>;
  vehicleRoutes: Record<string, string>;
  routes: RouteInfo[];
}

// Create a train icon
function createTrainIcon(color: string) {
  return L.divIcon({
    className: "train-marker",
    html: `<div style="
      width: 24px;
      height: 24px;
      border-radius: 50%;
      background: ${color};
      border: 3px solid white;
      box-shadow: 0 2px 6px rgba(0,0,0,0.4);
      display: flex;
      align-items: center;
      justify-content: center;
    ">
      <svg width="12" height="12" viewBox="0 0 24 24" fill="white" stroke="none">
        <path d="M12 2C8 2 5 3 5 7v9c0 2.5 2 4 4 4l-1.5 1.5V22h2l2-2h1l2 2h2v-.5L15 20c2 0 4-1.5 4-4V7c0-4-3-5-7-5zM9 18c-.8 0-1.5-.7-1.5-1.5S8.2 15 9 15s1.5.7 1.5 1.5S9.8 18 9 18zm6 0c-.8 0-1.5-.7-1.5-1.5S14.2 15 15 15s1.5.7 1.5 1.5S15.8 18 15 18zm2-7H7V7h10v4z"/>
      </svg>
    </div>`,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
    popupAnchor: [0, -12],
  });
}

// SoCal center
const DEFAULT_CENTER: [number, number] = [34.0, -117.8];
const DEFAULT_ZOOM = 9;

export default function TrainMapInner({
  vehicles,
  stops,
  shapes,
  routeColors,
  vehicleRoutes,
  routes,
}: TrainMapInnerProps) {
  return (
    <MapContainer
      center={DEFAULT_CENTER}
      zoom={DEFAULT_ZOOM}
      style={{ height: "100%", width: "100%" }}
      scrollWheelZoom={true}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/">CARTO</a>'
        url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
      />

      {/* Route lines */}
      {Object.entries(shapes).map(([routeId, points]) => {
        const color = routeColors[routeId] || "#666";
        const positions: [number, number][] = points.map((p) => [p.lat, p.lon]);
        return (
          <Polyline
            key={routeId}
            positions={positions}
            pathOptions={{
              color,
              weight: 4,
              opacity: 0.7,
            }}
          />
        );
      })}

      {/* Station markers */}
      {stops.map((stop) => (
        <CircleMarker
          key={stop.stopId}
          center={[stop.lat, stop.lon]}
          radius={4}
          pathOptions={{
            fillColor: "white",
            fillOpacity: 1,
            color: "#333",
            weight: 2,
          }}
        >
          <Tooltip direction="top" offset={[0, -5]}>
            {stop.stopName}
          </Tooltip>
        </CircleMarker>
      ))}

      {/* Live train positions */}
      {vehicles.map((vehicle) => {
        if (!vehicle.latitude || !vehicle.longitude) return null;
        const routeId = vehicleRoutes[vehicle.tripId] || "";
        const color = routeColors[routeId] || "#F58220";
        const route = routes.find((r) => r.routeId === routeId);
        const icon = createTrainIcon(color);

        return (
          <Marker
            key={vehicle.tripId}
            position={[vehicle.latitude, vehicle.longitude]}
            icon={icon}
          >
            <Popup>
              <div className="text-sm">
                <p className="font-bold" style={{ color }}>
                  {route?.shortName || route?.longName || routeId || "Unknown"}
                </p>
                <p className="text-gray-600">Trip: {vehicle.tripId}</p>
                {vehicle.speed !== undefined && vehicle.speed > 0 && (
                  <p className="text-gray-600">
                    Speed: {Math.round(vehicle.speed * 2.237)} mph
                  </p>
                )}
              </div>
            </Popup>
          </Marker>
        );
      })}
    </MapContainer>
  );
}
