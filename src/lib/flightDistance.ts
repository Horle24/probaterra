/**
 * FLIGHT DISTANCE & ARRIVAL DATE CALCULATOR
 * -----------------------------------------------------------------------
 * Uses the haversine great-circle formula to compute the straight-line
 * distance between two airports, then derives a realistic flight duration
 * (commercial average: ~900 km/h cruise, plus 1 hr taxi/climb/descent)
 * to calculate a realistic arrival datetime from a departure datetime.
 *
 * Airport coordinates are hardcoded for the airports in our mock OCR pool.
 * In production, swap the lookup for a real airport DB (OurAirports CSV,
 * AviationStack API, etc.).
 */

export interface AirportInfo {
  code: string;
  name: string;
  city: string;
  lat: number;
  lng: number;
  timezone: string; // IANA timezone string, used for display
}

/** Airport coordinate database (subset covering our mock OCR routes) */
export const AIRPORTS: Record<string, AirportInfo> = {
  LOS: { code: "LOS", name: "Murtala Muhammed International", city: "Lagos", lat: 6.5774, lng: 3.3212, timezone: "Africa/Lagos" },
  LHR: { code: "LHR", name: "London Heathrow", city: "London", lat: 51.4700, lng: -0.4543, timezone: "Europe/London" },
  JFK: { code: "JFK", name: "John F. Kennedy International", city: "New York", lat: 40.6413, lng: -73.7781, timezone: "America/New_York" },
  YYZ: { code: "YYZ", name: "Toronto Pearson International", city: "Toronto", lat: 43.6777, lng: -79.6248, timezone: "America/Toronto" },
  DUB: { code: "DUB", name: "Dublin Airport", city: "Dublin", lat: 53.4264, lng: -6.2499, timezone: "Europe/Dublin" },
  JNB: { code: "JNB", name: "O.R. Tambo International", city: "Johannesburg", lat: -26.1367, lng: 28.2411, timezone: "Africa/Johannesburg" },
  ABV: { code: "ABV", name: "Nnamdi Azikiwe International", city: "Abuja", lat: 9.0068, lng: 7.2632, timezone: "Africa/Lagos" },
  CDG: { code: "CDG", name: "Charles de Gaulle Airport", city: "Paris", lat: 49.0097, lng: 2.5479, timezone: "Europe/Paris" },
  FRA: { code: "FRA", name: "Frankfurt Airport", city: "Frankfurt", lat: 50.0379, lng: 8.5622, timezone: "Europe/Berlin" },
  AMS: { code: "AMS", name: "Amsterdam Schiphol", city: "Amsterdam", lat: 52.3086, lng: 4.7639, timezone: "Europe/Amsterdam" },
};

const EARTH_RADIUS_KM = 6371;
const CRUISE_SPEED_KMH = 900;
const GROUND_OPS_HOURS = 1.0; // taxi + climb + descent overhead

/** Haversine formula: returns distance in km between two lat/lng points */
export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(a));
}

/** Returns flight duration in decimal hours for a given distance in km */
export function flightDurationHours(distanceKm: number): number {
  return distanceKm / CRUISE_SPEED_KMH + GROUND_OPS_HOURS;
}

/**
 * Extracts a 3-letter IATA code from a location string like "Lagos (LOS)"
 * or just "LOS".
 */
export function extractIataCode(locationStr: string): string | null {
  const match = locationStr.match(/\(([A-Z]{3})\)/);
  if (match) return match[1];
  const bare = locationStr.trim().toUpperCase();
  if (bare.length === 3 && /^[A-Z]{3}$/.test(bare)) return bare;
  return null;
}

/**
 * Calculates the arrival datetime from a departure datetime, origin, and
 * destination. Returns the departure date + flight duration in ms.
 * Falls back to departure + 8 hours if either airport is unknown.
 */
export function calculateArrivalDate(
  departureIso: string,
  originStr: string,
  destinationStr: string
): string {
  const departure = new Date(departureIso);

  const originCode = extractIataCode(originStr);
  const destCode = extractIataCode(destinationStr);

  const originAirport = originCode ? AIRPORTS[originCode] : null;
  const destAirport = destCode ? AIRPORTS[destCode] : null;

  let durationHours = 8; // fallback

  if (originAirport && destAirport) {
    const distKm = haversineKm(
      originAirport.lat, originAirport.lng,
      destAirport.lat, destAirport.lng
    );
    durationHours = flightDurationHours(distKm);
  }

  const arrivalMs = departure.getTime() + durationHours * 3600 * 1000;
  return new Date(arrivalMs).toISOString();
}

/**
 * Returns a human-readable distance + duration summary for a route.
 * Used in the Travel Timeline PDF to show the physical basis for the
 * calculated arrival time.
 */
export function routeSummary(originStr: string, destinationStr: string): {
  distanceKm: number | null;
  durationHours: number | null;
  durationDisplay: string;
} {
  const originCode = extractIataCode(originStr);
  const destCode = extractIataCode(destinationStr);
  const originAirport = originCode ? AIRPORTS[originCode] : null;
  const destAirport = destCode ? AIRPORTS[destCode] : null;

  if (!originAirport || !destAirport) {
    return { distanceKm: null, durationHours: null, durationDisplay: "est. 8h 00m" };
  }

  const distKm = Math.round(haversineKm(
    originAirport.lat, originAirport.lng,
    destAirport.lat, destAirport.lng
  ));
  const hrs = flightDurationHours(distKm);
  const h = Math.floor(hrs);
  const m = Math.round((hrs - h) * 60);
  return {
    distanceKm: distKm,
    durationHours: hrs,
    durationDisplay: `${h}h ${m.toString().padStart(2, "0")}m`,
  };
}
