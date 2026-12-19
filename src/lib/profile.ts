import "server-only";
import type { Customer } from "./auth.ts";
import { userClient } from "./supabase/server.ts";
import type { Preferences, TripMode } from "./types.ts";

export type SavedAddress = { label: "home" | "office" | "airport" | "hotel" | "other"; address: string };
export type BillingProfile = { company: string; nif: string };
export type Profile = {
  tripMode: TripMode | null;
  preferences: Preferences | null;
  addresses: SavedAddress[];
  billing: BillingProfile[];
  favorites: string[];
};

const EMPTY: Profile = { tripMode: null, preferences: null, addresses: [], billing: [], favorites: [] };

/** App settings saved on the customer's profile. */
export async function getProfile(me: Customer | null): Promise<Profile> {
  if (!me) return EMPTY;
  const db = await userClient();
  const { data, error } = await db
    .from("profiles")
    .select("trip_mode, preferences, addresses, billing, favorites")
    .eq("id", me.id)
    .maybeSingle();
  if (error || !data) return EMPTY;
  return {
    tripMode: data.trip_mode ?? null,
    preferences: data.preferences ?? null,
    addresses: Array.isArray(data.addresses) ? data.addresses : [],
    billing: Array.isArray(data.billing) ? data.billing : [],
    favorites: Array.isArray(data.favorites) ? data.favorites : [],
  };
}
