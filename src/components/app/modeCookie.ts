import { MODE_COOKIE } from "@/lib/trip-modes";
import type { TripMode } from "@/lib/types";

/** Remembers the trip mode for a year (read by the server to shape the home screen). */
export function setModeCookie(mode: TripMode) {
  document.cookie = `${MODE_COOKIE}=${mode}; path=/; max-age=31536000; samesite=lax`;
}
