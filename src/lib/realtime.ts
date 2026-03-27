import type { RealtimeUpdate, ServiceAlert, VehiclePosition } from "./types";

const METROLINK_RT_TRIPS =
  "https://metrolink-gtfsrt.gbsdigital.us/feed/gtfsrt-trips";
const METROLINK_RT_VEHICLES =
  "https://metrolink-gtfsrt.gbsdigital.us/feed/gtfsrt-vehicles";
const METROLINK_ALERTS =
  "https://cdn.simplifytransit.com/metrolink/alerts/service-alerts.pb";

interface CachedData<T> {
  data: T;
  fetchedAt: number;
}

let tripsCache: CachedData<RealtimeUpdate[]> | null = null;
let vehiclesCache: CachedData<VehiclePosition[]> | null = null;
let alertsCache: CachedData<ServiceAlert[]> | null = null;

const CACHE_TTL = 30_000; // 30 seconds

function isCacheValid<T>(cache: CachedData<T> | null): cache is CachedData<T> {
  return cache !== null && Date.now() - cache.fetchedAt < CACHE_TTL;
}

async function decodeFeed(buf: ArrayBuffer) {
  const GtfsRealtimeBindings = await import("gtfs-realtime-bindings");
  return GtfsRealtimeBindings.transit_realtime.FeedMessage.decode(
    new Uint8Array(buf)
  );
}

export async function fetchTrips(apiKey: string): Promise<RealtimeUpdate[]> {
  if (isCacheValid(tripsCache)) return tripsCache.data;

  try {
    const res = await fetch(METROLINK_RT_TRIPS, {
      headers: { "X-Api-Key": apiKey },
    });
    if (!res.ok) throw new Error(`Trips API ${res.status}`);
    const buf = await res.arrayBuffer();
    const feed = await decodeFeed(buf);

    const updates: RealtimeUpdate[] = [];
    for (const entity of feed.entity) {
      const tu = entity.tripUpdate as any;
      if (!tu) continue;
      const trip = tu.trip || {};
      updates.push({
        tripId: trip.tripId || "",
        routeId: trip.routeId || "",
        stopTimeUpdates: (tu.stopTimeUpdate || []).map((stu: any) => ({
          stopId: stu.stopId || "",
          stopSequence: stu.stopSequence || 0,
          arrival: stu.arrival
            ? {
                delay: stu.arrival.delay || 0,
                time: stu.arrival.time ? Number(stu.arrival.time) : undefined,
              }
            : undefined,
          departure: stu.departure
            ? {
                delay: stu.departure.delay || 0,
                time: stu.departure.time
                  ? Number(stu.departure.time)
                  : undefined,
              }
            : undefined,
        })),
        timestamp: tu.timestamp ? Number(tu.timestamp) : undefined,
      });
    }

    tripsCache = { data: updates, fetchedAt: Date.now() };
    return updates;
  } catch (err) {
    console.error("Failed to fetch RT trips:", err);
    return tripsCache?.data || [];
  }
}

export async function fetchVehicles(
  apiKey: string
): Promise<VehiclePosition[]> {
  if (isCacheValid(vehiclesCache)) return vehiclesCache.data;

  try {
    const res = await fetch(METROLINK_RT_VEHICLES, {
      headers: { "X-Api-Key": apiKey },
    });
    if (!res.ok) throw new Error(`Vehicles API ${res.status}`);
    const buf = await res.arrayBuffer();
    const feed = await decodeFeed(buf);

    const vehicles: VehiclePosition[] = [];
    for (const entity of feed.entity) {
      const vp = entity.vehicle as any;
      if (!vp) continue;
      const pos = vp.position || {};
      const trip = vp.trip || {};
      vehicles.push({
        tripId: trip.tripId || "",
        latitude: pos.latitude || 0,
        longitude: pos.longitude || 0,
        bearing: pos.bearing ?? undefined,
        speed: pos.speed ?? undefined,
        timestamp: vp.timestamp ? Number(vp.timestamp) : undefined,
      });
    }

    vehiclesCache = { data: vehicles, fetchedAt: Date.now() };
    return vehicles;
  } catch (err) {
    console.error("Failed to fetch RT vehicles:", err);
    return vehiclesCache?.data || [];
  }
}

export async function fetchAlerts(): Promise<ServiceAlert[]> {
  if (isCacheValid(alertsCache)) return alertsCache.data;

  try {
    const res = await fetch(METROLINK_ALERTS);
    if (!res.ok) throw new Error(`Alerts API ${res.status}`);
    const buf = await res.arrayBuffer();
    const feed = await decodeFeed(buf);

    const alerts: ServiceAlert[] = [];
    for (const entity of feed.entity) {
      const alert = entity.alert;
      if (!alert) continue;
      alerts.push({
        id: entity.id,
        headerText: alert.headerText?.translation?.[0]?.text || "",
        descriptionText: alert.descriptionText?.translation?.[0]?.text || "",
        activePeriods: (alert.activePeriod || []).map((p: any) => ({
          start: p.start ? Number(p.start) : undefined,
          end: p.end ? Number(p.end) : undefined,
        })),
        informedEntities: (alert.informedEntity || []).map((e: any) => ({
          routeId: e.routeId || undefined,
          stopId: e.stopId || undefined,
        })),
      });
    }

    alertsCache = { data: alerts, fetchedAt: Date.now() };
    return alerts;
  } catch (err) {
    console.error("Failed to fetch alerts:", err);
    return alertsCache?.data || [];
  }
}
