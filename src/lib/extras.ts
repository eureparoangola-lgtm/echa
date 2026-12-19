export const EXTRAS_LIST = [
  "decoration",
  "child_seat",
  "english_driver",
  "name_sign",
  "extra_driver",
  "wifi",
  "escort",
] as const;
export type Extra = (typeof EXTRAS_LIST)[number];

/** Which special requests make sense for each service. */
export const EXTRAS_BY_SERVICE = {
  self_drive: ["child_seat", "extra_driver", "wifi"],
  with_driver: ["wifi", "decoration", "escort", "child_seat", "english_driver"],
  transfer: ["name_sign", "wifi", "child_seat", "english_driver"],
  event: ["decoration", "escort", "wifi", "english_driver"],
  protocol: ["escort", "english_driver", "name_sign", "wifi"],
} as const satisfies Record<string, readonly Extra[]>;

/**
 * Price of each extra in Kz, per day or per booking. null = "a confirmar": the team quotes it.
 * E.CHABANGO has not published these prices yet. Set them here once confirmed.
 */
export const EXTRA_PRICES: Record<Extra, { kz: number | null; per: "day" | "booking" }> = {
  decoration: { kz: null, per: "booking" },
  child_seat: { kz: null, per: "day" },
  english_driver: { kz: null, per: "day" },
  name_sign: { kz: 0, per: "booking" },
  extra_driver: { kz: null, per: "day" },
  wifi: { kz: null, per: "day" },
  escort: { kz: null, per: "day" },
};

/** Total of the priced extras, and whether some extras still need a price from the team. */
export function extrasTotal(extras: readonly string[], days: number): { total: number; toConfirm: boolean } {
  let total = 0;
  let toConfirm = false;
  for (const x of extras) {
    const p = EXTRA_PRICES[x as Extra];
    if (!p) continue;
    if (p.kz == null) toConfirm = true;
    else total += p.per === "day" ? p.kz * days : p.kz;
  }
  return { total, toConfirm };
}
