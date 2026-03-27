"use client";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { TrainStatusBadge } from "./train-status-badge";
import { formatGtfsTime, parseGtfsTime, type TripEntry } from "@/lib/schedule";
import type { RealtimeUpdate } from "@/lib/types";
import { isToday } from "date-fns";

interface ScheduleTableProps {
  trips: TripEntry[];
  realtimeUpdates: RealtimeUpdate[];
  loading: boolean;
  selectedDate: Date;
}

export function ScheduleTable({
  trips,
  realtimeUpdates,
  loading,
  selectedDate,
}: ScheduleTableProps) {
  if (loading) {
    return (
      <div className="space-y-2">
        {Array.from({ length: 8 }).map((_, i) => (
          <Skeleton key={i} className="h-12 w-full" />
        ))}
      </div>
    );
  }

  if (trips.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        <p className="text-lg">No trains scheduled for this date</p>
        <p className="text-sm mt-1">
          This could be a holiday or no service is running on this day.
        </p>
      </div>
    );
  }

  // Build realtime lookup: tripId -> delay at first stop
  const rtLookup = new Map<string, number>();
  for (const update of realtimeUpdates) {
    if (update.stopTimeUpdates.length > 0) {
      const firstUpdate = update.stopTimeUpdates[0];
      const delay = firstUpdate.departure?.delay ?? firstUpdate.arrival?.delay ?? 0;
      rtLookup.set(update.tripId, delay);
    }
  }

  // Determine if a trip is in the past (for today only)
  const now = new Date();
  const nowSeconds =
    now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
  const showingToday = isToday(selectedDate);

  return (
    <div className="rounded-md border overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/50">
            <TableHead className="w-[80px]">Train</TableHead>
            <TableHead className="w-[160px]">Line</TableHead>
            <TableHead>Origin</TableHead>
            <TableHead className="w-[90px]">Departs</TableHead>
            <TableHead>Destination</TableHead>
            <TableHead className="w-[90px]">Arrives</TableHead>
            <TableHead className="w-[80px]">Stops</TableHead>
            <TableHead className="w-[90px]">Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {trips.map((trip) => {
            const firstStop = trip.stops[0];
            const lastStop = trip.stops[trip.stops.length - 1];
            const departureSeconds = firstStop
              ? parseGtfsTime(firstStop.departureTime)
              : 0;
            const isPast = showingToday && departureSeconds < nowSeconds;
            const delay = rtLookup.get(trip.tripId);

            return (
              <TableRow
                key={trip.tripId}
                className={isPast ? "opacity-40" : undefined}
              >
                <TableCell className="font-mono font-medium">
                  {trip.tripShortName || trip.tripId.slice(-4)}
                </TableCell>
                <TableCell>
                  <span className="flex items-center gap-2">
                    <span
                      className="inline-block h-2.5 w-2.5 rounded-full shrink-0"
                      style={{
                        backgroundColor: `#${trip.routeColor}`,
                      }}
                    />
                    <span className="truncate text-sm">
                      {trip.routeShortName || trip.routeLongName}
                    </span>
                  </span>
                </TableCell>
                <TableCell className="text-sm">
                  {firstStop?.stopName || "—"}
                </TableCell>
                <TableCell className="font-mono text-sm">
                  {firstStop ? formatGtfsTime(firstStop.departureTime) : "—"}
                </TableCell>
                <TableCell className="text-sm">
                  {lastStop?.stopName || "—"}
                </TableCell>
                <TableCell className="font-mono text-sm">
                  {lastStop ? formatGtfsTime(lastStop.arrivalTime) : "—"}
                </TableCell>
                <TableCell>
                  <Badge variant="outline" className="text-xs">
                    {trip.stops.length}
                  </Badge>
                </TableCell>
                <TableCell>
                  {showingToday && !isPast ? (
                    <TrainStatusBadge delaySeconds={delay} />
                  ) : isPast ? (
                    <span className="text-xs text-muted-foreground">
                      Departed
                    </span>
                  ) : null}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
