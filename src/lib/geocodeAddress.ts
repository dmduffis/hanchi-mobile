import * as Location from "expo-location";

export type GeocodedPoint = {
  latitude: number;
  longitude: number;
};

export type ResolvedAddress = GeocodedPoint & {
  /** Street-style label from the system geocoder, when it can build one. */
  label: string;
};

/**
 * Turn a street address or place name into a map coordinate.
 * iOS and Android use the system geocoder. Web has no geocoder in this SDK.
 */
export async function geocodeAddress(
  query: string,
): Promise<GeocodedPoint | null> {
  const q = query.trim();
  if (q.length < 3) return null;
  try {
    const results = await Location.geocodeAsync(q);
    const hit = results.find(
      (item) =>
        Number.isFinite(item.latitude) && Number.isFinite(item.longitude),
    );
    if (!hit) return null;
    return { latitude: hit.latitude, longitude: hit.longitude };
  } catch {
    return null;
  }
}

function formatGeocodedAddress(
  place: Location.LocationGeocodedAddress,
  fallback: string,
): string {
  const formatted = place.formattedAddress?.trim();
  if (formatted) return formatted;
  const street = [place.streetNumber, place.street]
    .filter(Boolean)
    .join(" ")
    .trim();
  const city = place.city || place.district || place.subregion;
  const parts = [street || place.name, city, place.region].filter(Boolean);
  return parts.length > 0 ? parts.join(", ") : fallback;
}

/**
 * Geocode a typed address and turn the hit into a readable street label.
 * Falls back to the typed text when reverse geocoding has nothing to add.
 */
export async function resolveAddress(
  query: string,
): Promise<ResolvedAddress | null> {
  const point = await geocodeAddress(query);
  if (!point) return null;
  const typed = query.trim();
  try {
    const places = await Location.reverseGeocodeAsync(point);
    const place = places[0];
    if (!place) return { ...point, label: typed };
    return { ...point, label: formatGeocodedAddress(place, typed) };
  } catch {
    return { ...point, label: typed };
  }
}

/** Street number, zip, or a road suffix — treat the text as an address. */
export function looksLikeAddress(query: string): boolean {
  const s = query.trim();
  if (s.length < 3) return false;
  if (/\d/.test(s)) return true;
  return /\b(street|st|avenue|ave|blvd|boulevard|road|rd|drive|dr|lane|ln|way|place|pl|court|ct|highway|hwy|parkway|pkwy|circle|cir|terrace|ter)\b/i.test(
    s,
  );
}
