/** E.CHABANGO base: Largo Serpa Pinto, Mutamba, Luanda (approximate). */
export const BASE = { lat: -8.8155, lng: 13.2347 };

/** Straight-line distance in km. */
export function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6371;
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/**
 * Rough minutes by car in Luanda: straight line × 1.4 for the road network, at an average of
 * 22 km/h for city traffic. At least 2 minutes. An estimate only.
 */
export function etaMinutes(from: { lat: number; lng: number }, to: { lat: number; lng: number }): number {
  return Math.max(2, Math.round(((distanceKm(from, to) * 1.4) / 22) * 60));
}

export const validCoord = (lat: unknown, lng: unknown): lat is number =>
  typeof lat === "number" && typeof lng === "number" && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 && Number.isFinite(lat) && Number.isFinite(lng);
