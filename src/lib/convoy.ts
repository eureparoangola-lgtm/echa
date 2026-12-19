import type { ConvoyItem, Vehicle } from "./types.ts";

/** Ready-made convoys. The customer adjusts quantities before sending. */
export const CONVOY_PRESETS = {
  wedding: [
    { slug: "mercedes-s500-2025", qty: 1 },
    { slug: "land-cruiser-lc300", qty: 2 },
  ],
  protocol: [
    { slug: "land-cruiser-vxr", qty: 2 },
    { slug: "mercedes-van-v-2025", qty: 1 },
  ],
} as const;

/** Vehicles offered in the builder, by role. */
export const CONVOY_GROUPS = {
  main: ["mercedes-s500-2025", "limousine", "porsche-panamera", "bmw-serie-7", "nissan-patrol-2025-preto"],
  escort: ["land-cruiser-lc300", "land-cruiser-vxr", "novo-toyota-prado", "lexus-jeep-570"],
  guests: ["hyundai-staria", "mercedes-van-v-2025", "hyundai-h1", "toyota-hiace", "mini-autocarro"],
} as const;

export const MAX_CONVOY_QTY = 10;

/** Cleans a convoy sent by the browser: known vehicles only, 1 to 10 of each, at most 12 lines. */
export function cleanConvoy(raw: unknown, fleet: Pick<Vehicle, "slug" | "name">[]): ConvoyItem[] {
  if (!Array.isArray(raw)) return [];
  const out: ConvoyItem[] = [];
  for (const item of raw.slice(0, 12)) {
    if (!item || typeof item !== "object") continue;
    const { slug, qty } = item as { slug?: unknown; qty?: unknown };
    const v = fleet.find((f) => f.slug === slug);
    const n = typeof qty === "number" ? Math.floor(qty) : Number.NaN;
    if (!v || !(n >= 1 && n <= MAX_CONVOY_QTY)) continue;
    if (out.some((o) => o.slug === v.slug)) continue;
    out.push({ slug: v.slug, name: v.name, qty: n });
  }
  return out;
}

/** Indicative vehicle cost per day of a convoy; null if any vehicle is priced on request. */
export function convoyPerDay(items: { slug: string; qty: number }[], fleet: Pick<Vehicle, "slug" | "pricePerDay">[]): number | null {
  let sum = 0;
  for (const i of items) {
    const p = fleet.find((f) => f.slug === i.slug)?.pricePerDay;
    if (p == null) return null;
    sum += p * i.qty;
  }
  return sum;
}
