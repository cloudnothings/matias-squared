"use client";

import { useState, useEffect } from "react";
import { format } from "date-fns";
import { Header } from "@/components/header";
import { DateNavigator } from "@/components/date-navigator";
import { RouteSelector } from "@/components/route-selector";
import { ScheduleTable } from "@/components/schedule-table";
import { AlertsBanner } from "@/components/alerts-banner";
import { useSchedule } from "@/hooks/use-schedule";
import { useRealtime } from "@/hooks/use-realtime";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { RefreshCw, Map, List } from "lucide-react";
import { TrainMap } from "@/components/train-map";

interface RouteInfo {
  routeId: string;
  shortName: string;
  longName: string;
  color: string;
}

export default function HomePage() {
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [selectedRoute, setSelectedRoute] = useState<string | undefined>();
  const [routes, setRoutes] = useState<RouteInfo[]>([]);
  const [showMap, setShowMap] = useState(true);

  // Load routes on mount
  useEffect(() => {
    fetch("/data/metrolink/index.json")
      .then((res) => res.json())
      .then((data) => setRoutes(data.routes || []))
      .catch(console.error);
  }, []);

  const schedule = useSchedule(selectedDate, selectedRoute);
  const realtime = useRealtime();

  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      <main className="flex-1 container mx-auto px-4 py-6 space-y-6">
        {/* Service Alerts */}
        <AlertsBanner alerts={realtime.alerts} />

        {/* Controls */}
        <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
          <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
            <DateNavigator date={selectedDate} onDateChange={setSelectedDate} />
            <RouteSelector
              routes={routes}
              selectedRoute={selectedRoute}
              onRouteChange={setSelectedRoute}
            />
          </div>

          <div className="flex items-center gap-3 text-sm text-muted-foreground">
            <button
              onClick={() => setShowMap((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-sm hover:bg-accent transition-colors cursor-pointer"
            >
              {showMap ? <List className="h-4 w-4" /> : <Map className="h-4 w-4" />}
              {showMap ? "Schedule" : "Map"}
            </button>
            {realtime.fetchedAt && (
              <span className="flex items-center gap-1.5">
                <RefreshCw className="h-3 w-3 animate-spin" style={{ animationDuration: "3s" }} />
                Live data
              </span>
            )}
            <Badge variant="outline">
              {schedule.loading ? "..." : `${schedule.trips.length} trains`}
            </Badge>
          </div>
        </div>

        <Separator />

        {/* Schedule info line */}
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <span>
            Showing schedule for{" "}
            <span className="font-medium text-foreground">
              {format(selectedDate, "EEEE, MMMM d, yyyy")}
            </span>
          </span>
          {selectedRoute && (
            <>
              <span>&middot;</span>
              <span className="font-medium text-foreground">
                {routes.find((r) => r.routeId === selectedRoute)?.shortName ||
                  selectedRoute}
              </span>
            </>
          )}
        </div>

        {/* Train Map */}
        {showMap && (
          <TrainMap
            vehicles={realtime.vehicles}
            trips={realtime.trips}
            routes={routes}
          />
        )}

        {/* Error state */}
        {schedule.error && (
          <div className="rounded-md border border-red-200 bg-red-50 p-4 text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300">
            Failed to load schedule: {schedule.error}
          </div>
        )}

        {/* Schedule Table */}
        <ScheduleTable
          trips={schedule.trips}
          realtimeUpdates={realtime.trips}
          loading={schedule.loading}
          selectedDate={selectedDate}
        />

        {/* Footer info */}
        <div className="text-xs text-muted-foreground pt-4 pb-8 space-y-1">
          <p>
            Schedule data from Metrolink GTFS feed. Real-time data updates every
            30 seconds.
          </p>
          <p>
            Schedules beyond the published calendar are projected from recurring
            patterns and may change.
          </p>
        </div>
      </main>
    </div>
  );
}
