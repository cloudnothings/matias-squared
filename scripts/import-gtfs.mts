/**
 * Downloads and processes GTFS data from Metrolink (and eventually Coaster/Surfliner).
 * Outputs structured JSON files to public/data/ for use by the app.
 *
 * Run: npx tsx scripts/import-gtfs.mts
 */

import { parse } from "csv-parse/sync";
import * as fs from "fs";
import * as path from "path";
import JSZip from "jszip";

const FEEDS: { id: string; name: string; url: string }[] = [
  {
    id: "metrolink",
    name: "Metrolink",
    url: "https://metrolinktrains.com/globalassets/about/gtfs/gtfs.zip",
  },
];

const OUT_DIR = path.join(process.cwd(), "public", "data");

function parseCsv(text: string): Record<string, string>[] {
  return parse(text, { columns: true, skip_empty_lines: true, trim: true, bom: true });
}

async function downloadAndExtract(url: string): Promise<Map<string, string>> {
  console.log(`  Downloading ${url}...`);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to download: ${res.status}`);
  const buf = await res.arrayBuffer();
  const zip = await JSZip.loadAsync(buf);
  const files = new Map<string, string>();
  for (const [name, file] of Object.entries(zip.files)) {
    if (!file.dir) {
      files.set(path.basename(name), await file.async("text"));
    }
  }
  return files;
}

async function processFeed(feed: { id: string; name: string; url: string }) {
  console.log(`\nProcessing ${feed.name}...`);
  const files = await downloadAndExtract(feed.url);

  const getText = (name: string) => files.get(name) || "";

  const agencies = parseCsv(getText("agency.txt"));
  const routes = parseCsv(getText("routes.txt"));
  const stops = parseCsv(getText("stops.txt"));
  const trips = parseCsv(getText("trips.txt"));
  const stopTimes = parseCsv(getText("stop_times.txt"));
  const calendar = parseCsv(getText("calendar.txt"));
  const calendarDates = parseCsv(getText("calendar_dates.txt"));
  const shapes = parseCsv(getText("shapes.txt"));

  console.log(`  Routes: ${routes.length}`);
  console.log(`  Shapes: ${shapes.length}`);
  console.log(`  Stops: ${stops.length}`);
  console.log(`  Trips: ${trips.length}`);
  console.log(`  Stop times: ${stopTimes.length}`);
  console.log(`  Calendar entries: ${calendar.length}`);
  console.log(`  Calendar dates: ${calendarDates.length}`);

  // Build lookup maps
  const routeMap: Record<string, typeof routes[0]> = {};
  for (const r of routes) routeMap[r.route_id] = r;

  const stopMap: Record<string, typeof stops[0]> = {};
  for (const s of stops) stopMap[s.stop_id] = s;

  const agencyMap: Record<string, typeof agencies[0]> = {};
  for (const a of agencies) agencyMap[a.agency_id] = a;

  // Group stop times by trip_id
  const stopTimesByTrip: Record<string, typeof stopTimes> = {};
  for (const st of stopTimes) {
    if (!stopTimesByTrip[st.trip_id]) stopTimesByTrip[st.trip_id] = [];
    stopTimesByTrip[st.trip_id].push(st);
  }
  // Sort each trip's stops by sequence
  for (const tripId of Object.keys(stopTimesByTrip)) {
    stopTimesByTrip[tripId].sort(
      (a, b) => parseInt(a.stop_sequence) - parseInt(b.stop_sequence)
    );
  }

  // Build schedule entries grouped by route
  const scheduleByRoute: Record<string, unknown[]> = {};

  for (const trip of trips) {
    const route = routeMap[trip.route_id];
    if (!route) continue;
    const agency = agencyMap[route.agency_id] || agencies[0];
    const tripStops = stopTimesByTrip[trip.trip_id] || [];

    const entry = {
      tripId: trip.trip_id,
      tripShortName: trip.trip_short_name || "",
      routeId: trip.route_id,
      routeShortName: route.route_short_name || "",
      routeLongName: route.route_long_name || "",
      routeColor: route.route_color || "999999",
      directionId: trip.direction_id || "0",
      headsign: trip.trip_headsign || "",
      serviceId: trip.service_id,
      agencyId: agency.agency_id || feed.id,
      agencyName: agency.agency_name || feed.name,
      stops: tripStops.map((st) => ({
        stopId: st.stop_id,
        stopName: stopMap[st.stop_id]?.stop_name || st.stop_id,
        arrivalTime: st.arrival_time,
        departureTime: st.departure_time,
        stopSequence: parseInt(st.stop_sequence),
      })),
    };

    if (!scheduleByRoute[trip.route_id]) scheduleByRoute[trip.route_id] = [];
    scheduleByRoute[trip.route_id].push(entry);
  }

  // Sort trips within each route by first stop departure
  for (const routeId of Object.keys(scheduleByRoute)) {
    scheduleByRoute[routeId].sort((a: any, b: any) => {
      const aTime = a.stops[0]?.departureTime || "99:99:99";
      const bTime = b.stops[0]?.departureTime || "99:99:99";
      return aTime.localeCompare(bTime);
    });
  }

  // Write outputs
  const feedDir = path.join(OUT_DIR, feed.id);
  fs.mkdirSync(feedDir, { recursive: true });

  // Routes metadata
  const routesMeta = routes.map((r) => ({
    routeId: r.route_id,
    shortName: r.route_short_name || "",
    longName: r.route_long_name || "",
    color: r.route_color || "999999",
    textColor: r.route_text_color || "FFFFFF",
    agencyId: r.agency_id || feed.id,
  }));
  fs.writeFileSync(path.join(feedDir, "routes.json"), JSON.stringify(routesMeta));

  // Stops metadata
  const stopsMeta = stops.map((s) => ({
    stopId: s.stop_id,
    stopName: s.stop_name,
    lat: parseFloat(s.stop_lat),
    lon: parseFloat(s.stop_lon),
    parentStation: s.parent_station || null,
  }));
  fs.writeFileSync(path.join(feedDir, "stops.json"), JSON.stringify(stopsMeta));

  // Calendar
  fs.writeFileSync(path.join(feedDir, "calendar.json"), JSON.stringify(calendar));
  fs.writeFileSync(
    path.join(feedDir, "calendar_dates.json"),
    JSON.stringify(calendarDates)
  );

  // Shapes: group by shape_id, then map to routes via trips
  const shapesByShapeId: Record<string, { lat: number; lon: number; seq: number }[]> = {};
  for (const s of shapes) {
    if (!shapesByShapeId[s.shape_id]) shapesByShapeId[s.shape_id] = [];
    shapesByShapeId[s.shape_id].push({
      lat: parseFloat(s.shape_pt_lat),
      lon: parseFloat(s.shape_pt_lon),
      seq: parseInt(s.shape_pt_sequence),
    });
  }
  // Sort each shape by sequence
  for (const shapeId of Object.keys(shapesByShapeId)) {
    shapesByShapeId[shapeId].sort((a, b) => a.seq - b.seq);
  }

  // Map routes to shapes. Trips may not have shape_id, so we match by naming pattern.
  // Shape IDs follow pattern: AVin/AVout, OCin/OCout, etc.
  // We combine inbound + outbound for full route coverage, using the longer one.
  const routeShapeMapping: Record<string, string[]> = {
    "Antelope Valley Line": ["AVin", "AVout"],
    "Inland Emp.-Orange Co. Line": ["IEOCin", "IEOCout"],
    "Orange County Line": ["OCin", "OCout"],
    "Riverside Line": ["RIVERin", "RIVERout"],
    "San Bernardino Line": ["SBin", "SBout"],
    "Ventura County Line": ["VTin", "VTout"],
    "91 Line": ["91in", "91out"],
  };

  const routeShapes: Record<string, { lat: number; lon: number }[]> = {};
  for (const [routeId, shapeIds] of Object.entries(routeShapeMapping)) {
    let bestShape: { lat: number; lon: number }[] = [];
    for (const sid of shapeIds) {
      const pts = shapesByShapeId[sid];
      if (pts && pts.length > bestShape.length) {
        bestShape = pts.map((p) => ({ lat: p.lat, lon: p.lon }));
      }
    }
    if (bestShape.length > 0) {
      routeShapes[routeId] = bestShape;
    }
  }

  fs.writeFileSync(
    path.join(feedDir, "shapes.json"),
    JSON.stringify(routeShapes)
  );
  console.log(`  Route shapes: ${Object.keys(routeShapes).length}`);

  // Schedule by route (one file per route for efficient loading)
  for (const [routeId, entries] of Object.entries(scheduleByRoute)) {
    const safeId = routeId.replace(/[^a-zA-Z0-9_-]/g, "_");
    fs.writeFileSync(
      path.join(feedDir, `schedule_${safeId}.json`),
      JSON.stringify(entries)
    );
  }

  // Index file listing all route schedule files
  const index = {
    systemId: feed.id,
    systemName: feed.name,
    routes: routesMeta.map((r) => ({
      ...r,
      scheduleFile: `schedule_${r.routeId.replace(/[^a-zA-Z0-9_-]/g, "_")}.json`,
    })),
    generatedAt: new Date().toISOString(),
  };
  fs.writeFileSync(path.join(feedDir, "index.json"), JSON.stringify(index, null, 2));

  console.log(`  Written to ${feedDir}`);
}

async function main() {
  console.log("GTFS Import Script");
  console.log("==================");
  fs.mkdirSync(OUT_DIR, { recursive: true });

  for (const feed of FEEDS) {
    await processFeed(feed);
  }

  // Write top-level systems index
  const systemsIndex = FEEDS.map((f) => ({
    id: f.id,
    name: f.name,
    indexFile: `${f.id}/index.json`,
  }));
  fs.writeFileSync(
    path.join(OUT_DIR, "systems.json"),
    JSON.stringify(systemsIndex, null, 2)
  );

  console.log("\nDone! All GTFS data imported.");
}

main().catch((err) => {
  console.error("Error:", err);
  process.exit(1);
});
