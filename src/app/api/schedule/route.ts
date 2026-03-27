import { NextRequest, NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";
import { getTripsForDate, type TripEntry } from "@/lib/schedule";

export const dynamic = "force-dynamic";

async function loadJson<T>(filePath: string): Promise<T> {
  // In production on Vercel, read from the filesystem (public/ is available at build time)
  // Files are copied to .next/standalone during build
  const fullPath = path.join(process.cwd(), "public", filePath);
  const text = await fs.readFile(fullPath, "utf-8");
  return JSON.parse(text);
}

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const dateStr = searchParams.get("date"); // YYYY-MM-DD
  const routeId = searchParams.get("route") || undefined;
  const system = searchParams.get("system") || "metrolink";

  if (!dateStr) {
    return NextResponse.json(
      { error: "date parameter required" },
      { status: 400 }
    );
  }

  try {
    const index = await loadJson<{
      routes: {
        routeId: string;
        scheduleFile: string;
        shortName: string;
        longName: string;
        color: string;
      }[];
    }>(`data/${system}/index.json`);

    const calendar = await loadJson<any[]>(`data/${system}/calendar.json`);
    const calendarDates = await loadJson<any[]>(
      `data/${system}/calendar_dates.json`
    );

    const date = new Date(dateStr + "T12:00:00");

    // Load requested route(s)
    const routesToLoad = routeId
      ? index.routes.filter((r) => r.routeId === routeId)
      : index.routes;

    const allTrips: TripEntry[] = [];
    for (const route of routesToLoad) {
      const trips = await loadJson<TripEntry[]>(
        `data/${system}/${route.scheduleFile}`
      );
      allTrips.push(...trips);
    }

    const filtered = getTripsForDate(
      allTrips,
      calendar,
      calendarDates,
      date,
      routeId
    );

    // Sort by first stop departure time
    filtered.sort((a, b) => {
      const aTime = a.stops[0]?.departureTime || "99:99";
      const bTime = b.stops[0]?.departureTime || "99:99";
      return aTime.localeCompare(bTime);
    });

    return NextResponse.json({
      date: dateStr,
      system,
      routeId: routeId || "all",
      trips: filtered,
      totalTrips: filtered.length,
    });
  } catch (err: any) {
    console.error("Schedule API error:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
