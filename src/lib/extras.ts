export const EXTRAS_LIST = ["decoration", "child_seat", "english_driver", "name_sign", "extra_driver"] as const;
export type Extra = (typeof EXTRAS_LIST)[number];

/** Which special requests make sense for each service. */
export const EXTRAS_BY_SERVICE = {
  self_drive: ["child_seat", "extra_driver"],
  with_driver: ["child_seat", "english_driver"],
  transfer: ["name_sign", "child_seat", "english_driver"],
  event: ["decoration", "english_driver"],
  protocol: ["english_driver", "name_sign"],
} as const satisfies Record<string, readonly Extra[]>;
