import type { Vehicle } from "./types.ts";

/**
 * Where a vehicle is meant to go. Indicative, based on the model; E.CHABANGO should confirm.
 * city: asphalt in town. coast: asphalt and light dirt roads (beaches, Cabo Ledo).
 * province: 4x4 for unpaved inter-provincial roads.
 */
export const ROAD_GRADES = ["city", "coast", "province"] as const;
export type RoadGrade = (typeof ROAD_GRADES)[number];

const PROVINCE = new Set([
  "nissan-patrol-2025-preto",
  "land-cruiser-vxr",
  "land-cruiser-lc300",
  "novo-toyota-prado",
  "toyota-prado-txl",
  "lexus-jeep-570",
]);
const COAST = new Set([
  "jetour-t2",
  "jetour-t1",
  "beijing-x7",
  "beijing-x55",
  "hyundai-creta",
  "hyundai-h1",
  "hyundai-staria",
  "toyota-hiace",
  "baw-m7",
  "mercedes-van-v-2025",
  "mini-autocarro",
]);

export function roadGrade(v: Pick<Vehicle, "slug" | "category">): RoadGrade {
  if (PROVINCE.has(v.slug)) return "province";
  if (COAST.has(v.slug)) return "coast";
  if (v.category === "suv") return "coast";
  return "city";
}

export const is4x4 = (v: Pick<Vehicle, "slug" | "category">) => roadGrade(v) === "province";
