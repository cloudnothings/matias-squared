"use client";

import { AlertTriangle } from "lucide-react";
import type { ServiceAlert } from "@/lib/types";

interface AlertsBannerProps {
  alerts: ServiceAlert[];
}

export function AlertsBanner({ alerts }: AlertsBannerProps) {
  if (alerts.length === 0) return null;

  return (
    <div className="space-y-2">
      {alerts.map((alert) => (
        <div
          key={alert.id}
          className="flex items-start gap-2 rounded-md border border-yellow-200 bg-yellow-50 p-3 text-sm dark:border-yellow-900 dark:bg-yellow-950"
        >
          <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0 text-yellow-600 dark:text-yellow-400" />
          <div>
            <p className="font-medium text-yellow-800 dark:text-yellow-200">
              {alert.headerText}
            </p>
            {alert.descriptionText && (
              <p className="mt-1 text-yellow-700 dark:text-yellow-300 line-clamp-2">
                {alert.descriptionText}
              </p>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
