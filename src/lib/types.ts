export interface Agency {
  agency_id: string;
  agency_name: string;
  agency_url: string;
  agency_timezone: string;
}

export interface Route {
  route_id: string;
  agency_id: string;
  route_short_name: string;
  route_long_name: string;
  route_type: string;
  route_color?: string;
  route_text_color?: string;
}

export interface Stop {
  stop_id: string;
  stop_name: string;
  stop_lat: string;
  stop_lon: string;
  zone_id?: string;
  parent_station?: string;
}

export interface Trip {
  route_id: string;
  service_id: string;
  trip_id: string;
  trip_headsign?: string;
  trip_short_name?: string;
  direction_id?: string;
  block_id?: string;
  shape_id?: string;
}

export interface StopTime {
  trip_id: string;
  arrival_time: string;
  departure_time: string;
  stop_id: string;
  stop_sequence: string;
  pickup_type?: string;
  drop_off_type?: string;
}

export interface CalendarEntry {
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

export interface CalendarDate {
  service_id: string;
  date: string;
  exception_type: string; // 1 = added, 2 = removed
}

export interface GTFSData {
  agencies: Agency[];
  routes: Route[];
  stops: Stop[];
  trips: Trip[];
  stopTimes: StopTime[];
  calendar: CalendarEntry[];
  calendarDates: CalendarDate[];
}

export interface ScheduleEntry {
  tripId: string;
  tripShortName: string;
  routeId: string;
  routeShortName: string;
  routeLongName: string;
  routeColor: string;
  directionId: string;
  headsign: string;
  agencyId: string;
  agencyName: string;
  stops: ScheduleStop[];
}

export interface ScheduleStop {
  stopId: string;
  stopName: string;
  arrivalTime: string;
  departureTime: string;
  stopSequence: number;
}

export interface RealtimeUpdate {
  tripId: string;
  routeId: string;
  stopTimeUpdates: StopTimeUpdate[];
  vehicle?: VehiclePosition;
  timestamp?: number;
}

export interface StopTimeUpdate {
  stopId: string;
  stopSequence: number;
  arrival?: { delay: number; time?: number };
  departure?: { delay: number; time?: number };
}

export interface VehiclePosition {
  tripId: string;
  latitude: number;
  longitude: number;
  bearing?: number;
  speed?: number;
  timestamp?: number;
}

export interface ServiceAlert {
  id: string;
  headerText: string;
  descriptionText: string;
  activePeriods: { start?: number; end?: number }[];
  informedEntities: { routeId?: string; stopId?: string }[];
}

export type SystemId = "metrolink" | "coaster" | "surfliner";

export interface SystemInfo {
  id: SystemId;
  name: string;
  color: string;
}

export const SYSTEMS: Record<SystemId, SystemInfo> = {
  metrolink: { id: "metrolink", name: "Metrolink", color: "#F58220" },
  coaster: { id: "coaster", name: "Coaster", color: "#0072CE" },
  surfliner: { id: "surfliner", name: "Pacific Surfliner", color: "#1C4E9F" },
};
