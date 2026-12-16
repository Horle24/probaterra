import { extractIataCode } from "./flightDistance";

/**
 * JURISDICTION REGISTRY
 * -----------------------------------------------------------------------
 * Single source of truth for every selectable target jurisdiction.
 * The dropdown, the `Jurisdiction` type, flight-to-country matching, and
 * the PDF labels all derive from this list.
 *
 * To add a country: append one entry below. `airports` are the IATA codes
 * used to decide whether a flight enters or leaves that country (the
 * presence calculator matches on these). If you want arrival times
 * calculated from real distance for an airport, also add its coordinates
 * to AIRPORTS in flightDistance.ts; airports without coordinates still
 * match flights, they just use the 8h fallback duration.
 *
 * Keep `label` plain ASCII: the PDF engine uses standard Helvetica
 * (WinAnsi) and would fail to render other characters.
 * Never rename an existing `value`: saved cases store it.
 */
const JURISDICTION_DEFS = [
  { value: "algeria", label: "Algeria", airports: ["ALG"] },
  { value: "angola", label: "Angola", airports: ["LAD"] },
  { value: "argentina", label: "Argentina", airports: ["EZE", "AEP"] },
  { value: "australia", label: "Australia", airports: ["SYD", "MEL", "BNE", "PER", "ADL", "CBR", "OOL", "CNS"] },
  { value: "austria", label: "Austria", airports: ["VIE"] },
  { value: "bangladesh", label: "Bangladesh", airports: ["DAC"] },
  { value: "belgium", label: "Belgium", airports: ["BRU"] },
  { value: "brazil", label: "Brazil", airports: ["GRU", "GIG", "BSB"] },
  { value: "cameroon", label: "Cameroon", airports: ["DLA", "NSI"] },
  { value: "canada", label: "Canada", airports: ["YYZ", "YVR", "YUL", "YYC", "YOW"] },
  { value: "chile", label: "Chile", airports: ["SCL"] },
  { value: "china", label: "China", airports: ["PEK", "PVG", "CAN", "SZX"] },
  { value: "colombia", label: "Colombia", airports: ["BOG", "MDE"] },
  { value: "cote_divoire", label: "Cote d'Ivoire", airports: ["ABJ"] },
  { value: "denmark", label: "Denmark", airports: ["CPH"] },
  { value: "egypt", label: "Egypt", airports: ["CAI", "HRG", "SSH"] },
  { value: "ethiopia", label: "Ethiopia", airports: ["ADD"] },
  { value: "finland", label: "Finland", airports: ["HEL"] },
  { value: "france", label: "France", airports: ["CDG", "ORY", "NCE", "LYS"] },
  { value: "germany", label: "Germany", airports: ["FRA", "MUC", "BER", "DUS", "HAM"] },
  { value: "ghana", label: "Ghana", airports: ["ACC"] },
  { value: "greece", label: "Greece", airports: ["ATH", "SKG"] },
  { value: "hong_kong", label: "Hong Kong", airports: ["HKG"] },
  { value: "india", label: "India", airports: ["DEL", "BOM", "BLR", "MAA", "HYD", "CCU"] },
  { value: "indonesia", label: "Indonesia", airports: ["CGK", "DPS"] },
  { value: "ireland", label: "Ireland", airports: ["DUB", "SNN", "ORK"] },
  { value: "israel", label: "Israel", airports: ["TLV"] },
  { value: "italy", label: "Italy", airports: ["FCO", "MXP", "VCE", "NAP"] },
  { value: "jamaica", label: "Jamaica", airports: ["KIN", "MBJ"] },
  { value: "japan", label: "Japan", airports: ["NRT", "HND", "KIX"] },
  { value: "kenya", label: "Kenya", airports: ["NBO", "MBA"] },
  { value: "malaysia", label: "Malaysia", airports: ["KUL", "PEN"] },
  { value: "mauritius", label: "Mauritius", airports: ["MRU"] },
  { value: "mexico", label: "Mexico", airports: ["MEX", "CUN", "GDL"] },
  { value: "morocco", label: "Morocco", airports: ["CMN", "RAK"] },
  { value: "netherlands", label: "Netherlands", airports: ["AMS", "RTM"] },
  { value: "new_zealand", label: "New Zealand", airports: ["AKL", "WLG", "CHC", "ZQN"] },
  { value: "nigeria", label: "Nigeria", airports: ["LOS", "ABV", "PHC", "KAN", "ENU"] },
  { value: "norway", label: "Norway", airports: ["OSL", "BGO"] },
  { value: "pakistan", label: "Pakistan", airports: ["KHI", "LHE", "ISB"] },
  { value: "peru", label: "Peru", airports: ["LIM"] },
  { value: "philippines", label: "Philippines", airports: ["MNL", "CEB"] },
  { value: "poland", label: "Poland", airports: ["WAW", "KRK"] },
  { value: "portugal", label: "Portugal", airports: ["LIS", "OPO", "FAO"] },
  { value: "qatar", label: "Qatar", airports: ["DOH"] },
  { value: "rwanda", label: "Rwanda", airports: ["KGL"] },
  { value: "saudi_arabia", label: "Saudi Arabia", airports: ["RUH", "JED", "DMM"] },
  { value: "singapore", label: "Singapore", airports: ["SIN"] },
  { value: "south_africa", label: "South Africa", airports: ["JNB", "CPT", "DUR"] },
  { value: "south_korea", label: "South Korea", airports: ["ICN", "GMP"] },
  { value: "spain", label: "Spain", airports: ["MAD", "BCN", "AGP", "PMI"] },
  { value: "sri_lanka", label: "Sri Lanka", airports: ["CMB"] },
  { value: "sweden", label: "Sweden", airports: ["ARN", "GOT"] },
  { value: "switzerland", label: "Switzerland", airports: ["ZRH", "GVA"] },
  { value: "taiwan", label: "Taiwan", airports: ["TPE", "KHH"] },
  { value: "tanzania", label: "Tanzania", airports: ["DAR", "JRO", "ZNZ"] },
  { value: "thailand", label: "Thailand", airports: ["BKK", "HKT", "DMK"] },
  { value: "trinidad_and_tobago", label: "Trinidad and Tobago", airports: ["POS", "TAB"] },
  { value: "tunisia", label: "Tunisia", airports: ["TUN"] },
  { value: "turkey", label: "Turkey", airports: ["IST", "SAW", "AYT"] },
  { value: "uganda", label: "Uganda", airports: ["EBB"] },
  { value: "united_arab_emirates", label: "United Arab Emirates", airports: ["DXB", "AUH", "SHJ"] },
  { value: "united_kingdom", label: "United Kingdom", airports: ["LHR", "LGW", "MAN", "STN", "BHX", "EDI", "GLA", "LTN"] },
  { value: "united_states", label: "United States", airports: ["JFK", "LAX", "ORD", "ATL", "IAD", "MIA", "IAH", "EWR", "SFO", "BOS", "DFW"] },
  { value: "vietnam", label: "Vietnam", airports: ["SGN", "HAN"] },
  { value: "zambia", label: "Zambia", airports: ["LUN"] },
  { value: "zimbabwe", label: "Zimbabwe", airports: ["HRE"] },
] as const satisfies readonly { value: string; label: string; airports: readonly string[] }[];

export type Jurisdiction = (typeof JURISDICTION_DEFS)[number]["value"];

export interface JurisdictionDef {
  value: Jurisdiction;
  label: string;
  airports: readonly string[];
}

const DEFS: readonly JurisdictionDef[] = JURISDICTION_DEFS;

/** Dropdown options, sorted alphabetically by label. */
export const JURISDICTIONS: { value: Jurisdiction; label: string }[] = [...DEFS]
  .sort((a, b) => a.label.localeCompare(b.label))
  .map(({ value, label }) => ({ value, label }));

export function getJurisdiction(value: string): JurisdictionDef | undefined {
  return DEFS.find((j) => j.value === value);
}

/** Every registered jurisdiction with its airports (used by the OCR mock and tests). */
export function allJurisdictionDefs(): readonly JurisdictionDef[] {
  return DEFS;
}

/**
 * True if a flight location string such as "Sydney (SYD)" is inside the
 * given jurisdiction. Matches on IATA code first, then falls back to the
 * country name appearing in the text (e.g. "Gold Coast, Australia").
 * Unknown jurisdiction values fall back to a plain-text match so older
 * saved cases never break.
 */
export function locationInJurisdiction(location: string, jurisdictionValue: string): boolean {
  if (!location || !jurisdictionValue) return false;
  const def = getJurisdiction(jurisdictionValue);
  const text = location.toLowerCase();

  if (def) {
    const code = extractIataCode(location);
    if (code && def.airports.includes(code)) return true;
    return text.includes(def.label.toLowerCase());
  }

  const needle = jurisdictionValue.replace(/_/g, " ").toLowerCase();
  return text.includes(needle);
}
