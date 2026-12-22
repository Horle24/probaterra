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
  // --- Oceania ---
  SYD: { code: "SYD", name: "Sydney Kingsford Smith", city: "Sydney", lat: -33.9461, lng: 151.1772, timezone: "Australia/Sydney" },
  MEL: { code: "MEL", name: "Melbourne Airport", city: "Melbourne", lat: -37.6690, lng: 144.8410, timezone: "Australia/Melbourne" },
  BNE: { code: "BNE", name: "Brisbane Airport", city: "Brisbane", lat: -27.3842, lng: 153.1175, timezone: "Australia/Brisbane" },
  PER: { code: "PER", name: "Perth Airport", city: "Perth", lat: -31.9403, lng: 115.9669, timezone: "Australia/Perth" },
  ADL: { code: "ADL", name: "Adelaide Airport", city: "Adelaide", lat: -34.9450, lng: 138.5306, timezone: "Australia/Adelaide" },
  AKL: { code: "AKL", name: "Auckland Airport", city: "Auckland", lat: -37.0082, lng: 174.7850, timezone: "Pacific/Auckland" },
  WLG: { code: "WLG", name: "Wellington Airport", city: "Wellington", lat: -41.3272, lng: 174.8053, timezone: "Pacific/Auckland" },
  // --- North America ---
  LAX: { code: "LAX", name: "Los Angeles International", city: "Los Angeles", lat: 33.9416, lng: -118.4085, timezone: "America/Los_Angeles" },
  ORD: { code: "ORD", name: "Chicago O'Hare International", city: "Chicago", lat: 41.9742, lng: -87.9073, timezone: "America/Chicago" },
  ATL: { code: "ATL", name: "Hartsfield-Jackson Atlanta", city: "Atlanta", lat: 33.6407, lng: -84.4277, timezone: "America/New_York" },
  IAD: { code: "IAD", name: "Washington Dulles International", city: "Washington", lat: 38.9531, lng: -77.4565, timezone: "America/New_York" },
  MIA: { code: "MIA", name: "Miami International", city: "Miami", lat: 25.7959, lng: -80.2870, timezone: "America/New_York" },
  IAH: { code: "IAH", name: "Houston George Bush Intercontinental", city: "Houston", lat: 29.9902, lng: -95.3368, timezone: "America/Chicago" },
  YVR: { code: "YVR", name: "Vancouver International", city: "Vancouver", lat: 49.1967, lng: -123.1815, timezone: "America/Vancouver" },
  YUL: { code: "YUL", name: "Montreal Trudeau International", city: "Montreal", lat: 45.4706, lng: -73.7408, timezone: "America/Toronto" },
  MEX: { code: "MEX", name: "Mexico City International", city: "Mexico City", lat: 19.4363, lng: -99.0721, timezone: "America/Mexico_City" },
  // --- Caribbean & South America ---
  KIN: { code: "KIN", name: "Norman Manley International", city: "Kingston", lat: 17.9357, lng: -76.7875, timezone: "America/Jamaica" },
  POS: { code: "POS", name: "Piarco International", city: "Port of Spain", lat: 10.5954, lng: -61.3372, timezone: "America/Port_of_Spain" },
  GRU: { code: "GRU", name: "Sao Paulo Guarulhos International", city: "Sao Paulo", lat: -23.4356, lng: -46.4731, timezone: "America/Sao_Paulo" },
  EZE: { code: "EZE", name: "Ministro Pistarini International", city: "Buenos Aires", lat: -34.8222, lng: -58.5358, timezone: "America/Argentina/Buenos_Aires" },
  BOG: { code: "BOG", name: "El Dorado International", city: "Bogota", lat: 4.7016, lng: -74.1469, timezone: "America/Bogota" },
  SCL: { code: "SCL", name: "Arturo Merino Benitez International", city: "Santiago", lat: -33.3930, lng: -70.7858, timezone: "America/Santiago" },
  LIM: { code: "LIM", name: "Jorge Chavez International", city: "Lima", lat: -12.0219, lng: -77.1143, timezone: "America/Lima" },
  // --- Europe ---
  LGW: { code: "LGW", name: "London Gatwick", city: "London", lat: 51.1537, lng: -0.1821, timezone: "Europe/London" },
  MAN: { code: "MAN", name: "Manchester Airport", city: "Manchester", lat: 53.3537, lng: -2.2750, timezone: "Europe/London" },
  MUC: { code: "MUC", name: "Munich Airport", city: "Munich", lat: 48.3538, lng: 11.7861, timezone: "Europe/Berlin" },
  MAD: { code: "MAD", name: "Madrid Barajas", city: "Madrid", lat: 40.4983, lng: -3.5676, timezone: "Europe/Madrid" },
  BCN: { code: "BCN", name: "Barcelona El Prat", city: "Barcelona", lat: 41.2974, lng: 2.0833, timezone: "Europe/Madrid" },
  FCO: { code: "FCO", name: "Rome Fiumicino", city: "Rome", lat: 41.8003, lng: 12.2389, timezone: "Europe/Rome" },
  MXP: { code: "MXP", name: "Milan Malpensa", city: "Milan", lat: 45.6306, lng: 8.7281, timezone: "Europe/Rome" },
  LIS: { code: "LIS", name: "Lisbon Humberto Delgado", city: "Lisbon", lat: 38.7742, lng: -9.1342, timezone: "Europe/Lisbon" },
  BRU: { code: "BRU", name: "Brussels Airport", city: "Brussels", lat: 50.9014, lng: 4.4844, timezone: "Europe/Brussels" },
  ZRH: { code: "ZRH", name: "Zurich Airport", city: "Zurich", lat: 47.4647, lng: 8.5492, timezone: "Europe/Zurich" },
  ARN: { code: "ARN", name: "Stockholm Arlanda", city: "Stockholm", lat: 59.6498, lng: 17.9238, timezone: "Europe/Stockholm" },
  OSL: { code: "OSL", name: "Oslo Gardermoen", city: "Oslo", lat: 60.1976, lng: 11.1004, timezone: "Europe/Oslo" },
  CPH: { code: "CPH", name: "Copenhagen Airport", city: "Copenhagen", lat: 55.6180, lng: 12.6508, timezone: "Europe/Copenhagen" },
  HEL: { code: "HEL", name: "Helsinki-Vantaa", city: "Helsinki", lat: 60.3172, lng: 24.9633, timezone: "Europe/Helsinki" },
  VIE: { code: "VIE", name: "Vienna International", city: "Vienna", lat: 48.1103, lng: 16.5697, timezone: "Europe/Vienna" },
  WAW: { code: "WAW", name: "Warsaw Chopin", city: "Warsaw", lat: 52.1657, lng: 20.9671, timezone: "Europe/Warsaw" },
  ATH: { code: "ATH", name: "Athens International", city: "Athens", lat: 37.9364, lng: 23.9445, timezone: "Europe/Athens" },
  IST: { code: "IST", name: "Istanbul Airport", city: "Istanbul", lat: 41.2753, lng: 28.7519, timezone: "Europe/Istanbul" },
  // --- Middle East ---
  DXB: { code: "DXB", name: "Dubai International", city: "Dubai", lat: 25.2532, lng: 55.3657, timezone: "Asia/Dubai" },
  AUH: { code: "AUH", name: "Abu Dhabi International", city: "Abu Dhabi", lat: 24.4330, lng: 54.6511, timezone: "Asia/Dubai" },
  DOH: { code: "DOH", name: "Hamad International", city: "Doha", lat: 25.2731, lng: 51.6081, timezone: "Asia/Qatar" },
  RUH: { code: "RUH", name: "King Khalid International", city: "Riyadh", lat: 24.9578, lng: 46.6989, timezone: "Asia/Riyadh" },
  JED: { code: "JED", name: "King Abdulaziz International", city: "Jeddah", lat: 21.6796, lng: 39.1565, timezone: "Asia/Riyadh" },
  TLV: { code: "TLV", name: "Ben Gurion International", city: "Tel Aviv", lat: 32.0114, lng: 34.8867, timezone: "Asia/Jerusalem" },
  // --- Africa ---
  CPT: { code: "CPT", name: "Cape Town International", city: "Cape Town", lat: -33.9715, lng: 18.6021, timezone: "Africa/Johannesburg" },
  ACC: { code: "ACC", name: "Kotoka International", city: "Accra", lat: 5.6052, lng: -0.1668, timezone: "Africa/Accra" },
  NBO: { code: "NBO", name: "Jomo Kenyatta International", city: "Nairobi", lat: -1.3192, lng: 36.9278, timezone: "Africa/Nairobi" },
  ADD: { code: "ADD", name: "Bole International", city: "Addis Ababa", lat: 8.9779, lng: 38.7993, timezone: "Africa/Addis_Ababa" },
  CAI: { code: "CAI", name: "Cairo International", city: "Cairo", lat: 30.1219, lng: 31.4056, timezone: "Africa/Cairo" },
  CMN: { code: "CMN", name: "Mohammed V International", city: "Casablanca", lat: 33.3675, lng: -7.5898, timezone: "Africa/Casablanca" },
  DLA: { code: "DLA", name: "Douala International", city: "Douala", lat: 4.0061, lng: 9.7194, timezone: "Africa/Douala" },
  KGL: { code: "KGL", name: "Kigali International", city: "Kigali", lat: -1.9686, lng: 30.1395, timezone: "Africa/Kigali" },
  EBB: { code: "EBB", name: "Entebbe International", city: "Entebbe", lat: 0.0424, lng: 32.4435, timezone: "Africa/Kampala" },
  DAR: { code: "DAR", name: "Julius Nyerere International", city: "Dar es Salaam", lat: -6.8781, lng: 39.2026, timezone: "Africa/Dar_es_Salaam" },
  LUN: { code: "LUN", name: "Kenneth Kaunda International", city: "Lusaka", lat: -15.3308, lng: 28.4526, timezone: "Africa/Lusaka" },
  HRE: { code: "HRE", name: "Robert Gabriel Mugabe International", city: "Harare", lat: -17.9318, lng: 31.0928, timezone: "Africa/Harare" },
  ABJ: { code: "ABJ", name: "Felix Houphouet-Boigny International", city: "Abidjan", lat: 5.2614, lng: -3.9263, timezone: "Africa/Abidjan" },
  MRU: { code: "MRU", name: "Sir Seewoosagur Ramgoolam International", city: "Port Louis", lat: -20.4302, lng: 57.6836, timezone: "Indian/Mauritius" },
  ALG: { code: "ALG", name: "Houari Boumediene Airport", city: "Algiers", lat: 36.6910, lng: 3.2154, timezone: "Africa/Algiers" },
  TUN: { code: "TUN", name: "Tunis-Carthage International", city: "Tunis", lat: 36.8510, lng: 10.2272, timezone: "Africa/Tunis" },
  LAD: { code: "LAD", name: "Quatro de Fevereiro Airport", city: "Luanda", lat: -8.8584, lng: 13.2312, timezone: "Africa/Luanda" },
  // --- Asia ---
  DEL: { code: "DEL", name: "Indira Gandhi International", city: "New Delhi", lat: 28.5562, lng: 77.1000, timezone: "Asia/Kolkata" },
  BOM: { code: "BOM", name: "Chhatrapati Shivaji Maharaj International", city: "Mumbai", lat: 19.0896, lng: 72.8656, timezone: "Asia/Kolkata" },
  KHI: { code: "KHI", name: "Jinnah International", city: "Karachi", lat: 24.9065, lng: 67.1608, timezone: "Asia/Karachi" },
  DAC: { code: "DAC", name: "Hazrat Shahjalal International", city: "Dhaka", lat: 23.8433, lng: 90.3978, timezone: "Asia/Dhaka" },
  CMB: { code: "CMB", name: "Bandaranaike International", city: "Colombo", lat: 7.1808, lng: 79.8841, timezone: "Asia/Colombo" },
  SIN: { code: "SIN", name: "Singapore Changi", city: "Singapore", lat: 1.3644, lng: 103.9915, timezone: "Asia/Singapore" },
  KUL: { code: "KUL", name: "Kuala Lumpur International", city: "Kuala Lumpur", lat: 2.7456, lng: 101.7099, timezone: "Asia/Kuala_Lumpur" },
  BKK: { code: "BKK", name: "Suvarnabhumi Airport", city: "Bangkok", lat: 13.6900, lng: 100.7501, timezone: "Asia/Bangkok" },
  CGK: { code: "CGK", name: "Soekarno-Hatta International", city: "Jakarta", lat: -6.1256, lng: 106.6559, timezone: "Asia/Jakarta" },
  MNL: { code: "MNL", name: "Ninoy Aquino International", city: "Manila", lat: 14.5086, lng: 121.0194, timezone: "Asia/Manila" },
  SGN: { code: "SGN", name: "Tan Son Nhat International", city: "Ho Chi Minh City", lat: 10.8188, lng: 106.6520, timezone: "Asia/Ho_Chi_Minh" },
  HKG: { code: "HKG", name: "Hong Kong International", city: "Hong Kong", lat: 22.3080, lng: 113.9185, timezone: "Asia/Hong_Kong" },
  PEK: { code: "PEK", name: "Beijing Capital International", city: "Beijing", lat: 40.0799, lng: 116.5844, timezone: "Asia/Shanghai" },
  PVG: { code: "PVG", name: "Shanghai Pudong International", city: "Shanghai", lat: 31.1443, lng: 121.8083, timezone: "Asia/Shanghai" },
  NRT: { code: "NRT", name: "Narita International", city: "Tokyo", lat: 35.7720, lng: 140.3929, timezone: "Asia/Tokyo" },
  ICN: { code: "ICN", name: "Incheon International", city: "Seoul", lat: 37.4602, lng: 126.4407, timezone: "Asia/Seoul" },
  TPE: { code: "TPE", name: "Taiwan Taoyuan International", city: "Taipei", lat: 25.0797, lng: 121.2342, timezone: "Asia/Taipei" },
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
