import "server-only";
import { cookies } from "next/headers";
import { MODE_COOKIE } from "./trip-modes.ts";
import { TRIP_MODES, type TripMode } from "./types.ts";

/** The trip mode chosen at onboarding (cookie), or null. */
export async function getTripMode(): Promise<TripMode | null> {
  const v = (await cookies()).get(MODE_COOKIE)?.value;
  return TRIP_MODES.includes(v as TripMode) ? (v as TripMode) : null;
}
