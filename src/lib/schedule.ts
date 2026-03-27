import { format, parse, subDays, addDays, isWithinInterval } from "date-fns";

interface CalendarEntry {
  service_id: string;
  monday: string;
  tuesday: string;
  wednesday: string;
  thursday: string;
  friday: string;
  saturday: string;
  sunday: string;
  start_date: string;
  end_date: string;
}

interface CalendarDate {
  service_id: string;
  date: string;
  exception_type: string;
}

interface TripStop {
  stopId: string;
  stopName: string;
  arrivalTime: string;
  departureTime: string;
  stopSequence: number;
}

export interface TripEntry {
  tripId: string;
  tripShortName: string;
  routeId: string;
  routeShortName: string;
  routeLongName: string;
  routeColor: string;
  directionId: string;
  headsign: string;
  serviceId: string;
  agencyId: string;
  agencyName: string;
  stops: TripStop[];
}

const DAY_NAMES = [
  "sunday",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
] as const;

/**
 * Get active service IDs for a given date.
 * For dates beyond the calendar end_date, we project forward using day-of-week matching.
 */
export function getActiveServiceIds(
  calendar: CalendarEntry[],
  calendarDates: CalendarDate[],
  dateStr: string // YYYYMMDD
): Set<string> {
  const targetDate = parse(dateStr, "yyyyMMdd", new Date());
  const dayOfWeek = targetDate.getDay(); // 0=Sun, 6=Sat
  const dayName = DAY_NAMES[dayOfWeek];

  const activeServices = new Set<string>();

  for (const entry of calendar) {
    const start = parse(entry.start_date, "yyyyMMdd", new Date());
    const end = parse(entry.end_date, "yyyyMMdd", new Date());

    // Check if within range or project forward
    const withinRange = isWithinInterval(targetDate, { start, end });
    const beyondRange = targetDate > end;

    if (withinRange || beyondRange) {
      // Check if service runs on this day of week
      if (entry[dayName] === "1") {
        activeServices.add(entry.service_id);
      }
    }
  }

  // Apply calendar_dates exceptions
  for (const cd of calendarDates) {
    if (cd.date === dateStr) {
      if (cd.exception_type === "1") {
        activeServices.add(cd.service_id);
      } else if (cd.exception_type === "2") {
        activeServices.delete(cd.service_id);
      }
    }
  }

  return activeServices;
}

/**
 * Filter trips for a given date.
 */
export function getTripsForDate(
  trips: TripEntry[],
  calendar: CalendarEntry[],
  calendarDates: CalendarDate[],
  date: Date,
  routeId?: string
): TripEntry[] {
  const dateStr = format(date, "yyyyMMdd");
  const activeServiceIds = getActiveServiceIds(calendar, calendarDates, dateStr);

  return trips.filter((trip) => {
    if (!activeServiceIds.has(trip.serviceId)) return false;
    if (routeId && trip.routeId !== routeId) return false;
    return true;
  });
}

/**
 * Parse GTFS time (HH:MM:SS, can be >24h for next-day trips) into
 * total seconds from midnight for sorting.
 */
export function parseGtfsTime(time: string): number {
  const [h, m, s] = time.split(":").map(Number);
  return h * 3600 + m * 60 + (s || 0);
}

/**
 * Format GTFS time into 12h display format.
 * Handles times >= 24:00:00 (next day).
 */
export function formatGtfsTime(time: string): string {
  if (!time) return "";
  const [h, m] = time.split(":").map(Number);
  const hour = h % 24;
  const ampm = hour >= 12 ? "PM" : "AM";
  const displayHour = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
  return `${displayHour}:${m.toString().padStart(2, "0")} ${ampm}`;
}

/**
 * Get past week date range + future dates.
 */
export function getDateRange(centerDate: Date): Date[] {
  const dates: Date[] = [];
  // 7 days in the past
  for (let i = 7; i >= 1; i--) {
    dates.push(subDays(centerDate, i));
  }
  // Today
  dates.push(centerDate);
  // 7 days in the future (user can navigate further)
  for (let i = 1; i <= 7; i++) {
    dates.push(addDays(centerDate, i));
  }
  return dates;
}
