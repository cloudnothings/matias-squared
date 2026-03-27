"use client";

import { Badge } from "@/components/ui/badge";

interface TrainStatusBadgeProps {
  delaySeconds?: number;
}

export function TrainStatusBadge({ delaySeconds }: TrainStatusBadgeProps) {
  if (delaySeconds === undefined || delaySeconds === null) {
    return null;
  }

  if (delaySeconds <= 0) {
    return (
      <Badge variant="default" className="bg-green-600 hover:bg-green-700 text-xs">
        On Time
      </Badge>
    );
  }

  const delayMinutes = Math.round(delaySeconds / 60);

  if (delayMinutes <= 5) {
    return (
      <Badge variant="default" className="bg-yellow-500 hover:bg-yellow-600 text-xs text-black">
        +{delayMinutes}m
      </Badge>
    );
  }

  return (
    <Badge variant="destructive" className="text-xs">
      +{delayMinutes}m
    </Badge>
  );
}
