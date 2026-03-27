"use client";

import { Train } from "lucide-react";

export function Header() {
  return (
    <header className="border-b bg-card">
      <div className="container mx-auto px-4 py-4 flex items-center gap-3">
        <div className="flex items-center gap-2">
          <Train className="h-6 w-6 text-primary" />
          <h1 className="text-xl font-bold tracking-tight">
            SoCal Rail Tracker
          </h1>
        </div>
        <span className="text-sm text-muted-foreground hidden sm:inline">
          Southern California Commuter Train Schedules
        </span>
      </div>
    </header>
  );
}
