import type { Category, Service, TripMode } from "./types.ts";

/** How each trip mode reshapes the app home and the defaults of a booking. */
export const MODE_CONFIG: Record<
  TripMode,
  { featured: string[]; categories: Category[]; service: Service; extras: string[]; quick: QuickLink[] }
> = {
  leisure: {
    featured: ["nissan-patrol-2025-preto", "jetour-t2", "hyundai-creta", "suzuki-s-presso"],
    categories: ["economy", "suv"],
    service: "self_drive",
    extras: [],
    quick: ["selfDrive", "transfer", "tourism", "events"],
  },
  executive: {
    featured: ["mercedes-s500-2025", "bmw-serie-7", "lexus-es-350", "land-cruiser-vxr"],
    categories: ["executive", "luxury"],
    service: "with_driver",
    extras: ["wifi"],
    quick: ["transfer", "protocol", "withDriver", "events"],
  },
  events: {
    featured: ["mercedes-s500-2025", "limousine", "porsche-panamera", "hyundai-staria"],
    categories: ["executive", "limousine", "van"],
    service: "event",
    extras: ["decoration"],
    quick: ["wedding", "events", "protocol", "transfer"],
  },
  tourism: {
    featured: ["land-cruiser-lc300", "novo-toyota-prado", "nissan-patrol-2025-preto", "hyundai-h1"],
    categories: ["suv", "van"],
    service: "with_driver",
    extras: [],
    quick: ["tourism", "withDriver", "transfer", "selfDrive"],
  },
};

export type QuickLink = "selfDrive" | "withDriver" | "transfer" | "protocol" | "events" | "wedding" | "tourism";

export const MODE_COOKIE = "ech-mode";
