"use client";

import { useState, useEffect, useCallback } from "react";
import type { RealtimeUpdate, VehiclePosition, ServiceAlert } from "@/lib/types";

interface RealtimeData {
  trips: RealtimeUpdate[];
  vehicles: VehiclePosition[];
  alerts: ServiceAlert[];
  hasApiKey: boolean;
  fetchedAt: string | null;
  loading: boolean;
  error: string | null;
}

export function useRealtime(pollInterval = 30_000) {
  const [data, setData] = useState<RealtimeData>({
    trips: [],
    vehicles: [],
    alerts: [],
    hasApiKey: false,
    fetchedAt: null,
    loading: true,
    error: null,
  });

  const fetchData = useCallback(async () => {
    try {
      const res = await fetch("/api/realtime");
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      setData({
        trips: json.trips || [],
        vehicles: json.vehicles || [],
        alerts: json.alerts || [],
        hasApiKey: json.hasApiKey,
        fetchedAt: json.fetchedAt,
        loading: false,
        error: null,
      });
    } catch (err: any) {
      setData((prev) => ({
        ...prev,
        loading: false,
        error: err.message,
      }));
    }
  }, []);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, pollInterval);
    return () => clearInterval(interval);
  }, [fetchData, pollInterval]);

  return data;
}
