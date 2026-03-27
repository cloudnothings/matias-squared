"use client";

import { useState } from "react";
import { format, subDays, addDays, isToday, isBefore, startOfDay } from "date-fns";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ChevronLeft, ChevronRight, CalendarIcon } from "lucide-react";

interface DateNavigatorProps {
  date: Date;
  onDateChange: (date: Date) => void;
}

export function DateNavigator({ date, onDateChange }: DateNavigatorProps) {
  const [open, setOpen] = useState(false);
  const minDate = subDays(new Date(), 7);

  const goBack = () => {
    const prev = subDays(date, 1);
    if (!isBefore(startOfDay(prev), startOfDay(minDate))) {
      onDateChange(prev);
    }
  };

  const goForward = () => {
    onDateChange(addDays(date, 1));
  };

  const goToday = () => {
    onDateChange(new Date());
  };

  const canGoBack = !isBefore(
    startOfDay(subDays(date, 1)),
    startOfDay(minDate)
  );

  return (
    <div className="flex items-center gap-2">
      <Button
        variant="outline"
        size="icon"
        onClick={goBack}
        disabled={!canGoBack}
        className="h-8 w-8"
      >
        <ChevronLeft className="h-4 w-4" />
      </Button>

      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          className="inline-flex items-center justify-start gap-2 rounded-md border border-input bg-background px-3 py-2 text-sm font-normal ring-offset-background hover:bg-accent hover:text-accent-foreground min-w-[180px] cursor-pointer"
        >
          <CalendarIcon className="h-4 w-4" />
          {format(date, "EEE, MMM d, yyyy")}
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <Calendar
            mode="single"
            selected={date}
            onSelect={(d) => {
              if (d) {
                onDateChange(d);
                setOpen(false);
              }
            }}
            disabled={(d) => isBefore(startOfDay(d), startOfDay(minDate))}
          />
        </PopoverContent>
      </Popover>

      <Button
        variant="outline"
        size="icon"
        onClick={goForward}
        className="h-8 w-8"
      >
        <ChevronRight className="h-4 w-4" />
      </Button>

      {!isToday(date) && (
        <Button variant="ghost" size="sm" onClick={goToday}>
          Today
        </Button>
      )}
    </div>
  );
}
