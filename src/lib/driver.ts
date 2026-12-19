import "server-only";
import { serviceRoleConfigured } from "./supabase/config.ts";
import { serviceClient } from "./supabase/server.ts";
import type { Booking } from "./types.ts";

/** The booking a driver link opens, or null. The token is the only key, so it is long and random. */
export async function bookingForDriver(token: string): Promise<Booking | null> {
  if (!/^[A-Za-z0-9_-]{32,80}$/.test(token) || !serviceRoleConfigured()) return null;
  const db = serviceClient();
  const { data: link } = await db.from("driver_links").select("booking_id").eq("token", token).maybeSingle();
  if (!link) return null;
  const { data } = await db.from("bookings").select("*").eq("id", link.booking_id).maybeSingle();
  return (data as Booking) ?? null;
}

export function newDriverToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  return Buffer.from(bytes).toString("base64url");
}
