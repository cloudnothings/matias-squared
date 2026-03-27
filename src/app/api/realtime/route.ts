import { NextResponse } from "next/server";
import { fetchTrips, fetchVehicles, fetchAlerts } from "@/lib/realtime";

export const dynamic = "force-dynamic";

export async function GET() {
  const apiKey = process.env.METROLINK_API_KEY;

  const [trips, vehicles, alerts] = await Promise.all([
    apiKey ? fetchTrips(apiKey) : Promise.resolve([]),
    apiKey ? fetchVehicles(apiKey) : Promise.resolve([]),
    fetchAlerts(),
  ]);

  return NextResponse.json({
    trips,
    vehicles,
    alerts,
    hasApiKey: !!apiKey,
    fetchedAt: new Date().toISOString(),
  });
}
