"use client";

import { useState, useEffect } from "react";
import { format } from "date-fns";
import type { TripEntry } from "@/lib/schedule";

interface ScheduleData {
  trips: TripEntry[];
  loading: boolean;
  error: string | null;
}

export function useSchedule(date: Date, routeId?: string, system = "metrolink") {
  const [data, setData] = useState<ScheduleData>({
    trips: [],
    loading: true,
    error: null,
  });

  useEffect(() => {
    let cancelled = false;
    setData((prev) => ({ ...prev, loading: true }));

    const dateStr = format(date, "yyyy-MM-dd");
    const params = new URLSearchParams({ date: dateStr, system });
    if (routeId) params.set("route", routeId);

    fetch(`/api/schedule?${params}`)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((json) => {
        if (!cancelled) {
          setData({ trips: json.trips || [], loading: false, error: null });
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setData({ trips: [], loading: false, error: err.message });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [date, routeId, system]);

  return data;
}
