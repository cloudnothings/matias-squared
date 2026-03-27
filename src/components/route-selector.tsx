"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface RouteInfo {
  routeId: string;
  shortName: string;
  longName: string;
  color: string;
}

interface RouteSelectorProps {
  routes: RouteInfo[];
  selectedRoute: string | undefined;
  onRouteChange: (routeId: string | undefined) => void;
}

export function RouteSelector({
  routes,
  selectedRoute,
  onRouteChange,
}: RouteSelectorProps) {
  return (
    <Select
      value={selectedRoute || "all"}
      onValueChange={(val) => onRouteChange(!val || val === "all" ? undefined : val)}
    >
      <SelectTrigger className="w-[220px]">
        <SelectValue placeholder="All Lines" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="all">All Lines</SelectItem>
        {routes.map((route) => (
          <SelectItem key={route.routeId} value={route.routeId}>
            <span className="flex items-center gap-2">
              <span
                className="inline-block h-3 w-3 rounded-full"
                style={{ backgroundColor: `#${route.color}` }}
              />
              {route.shortName || route.longName}
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
