"use server";
import { normalizePhone } from "@/lib/format";
import { serviceRoleConfigured } from "@/lib/supabase/config";
import { serviceClient } from "@/lib/supabase/server";
import type { Booking } from "@/lib/types";

export type PublicBooking = Pick<
  Booking,
  | "reference"
  | "status"
  | "service"
  | "vehicle_name"
  | "start_at"
  | "end_at"
  | "pickup_location"
  | "pickup_address"
  | "return_location"
  | "return_address"
  | "estimated_total_kz"
  | "days"
>;

export type LookupState =
  | { status: "idle" }
  | { status: "unavailable" }
  | { status: "not_found" }
  | { status: "found"; booking: PublicBooking };

export async function lookupBooking(_prev: LookupState, fd: FormData): Promise<LookupState> {
  if (!serviceRoleConfigured()) return { status: "unavailable" };
  const reference = String(fd.get("reference") ?? "").trim().toUpperCase();
  const phone = normalizePhone(String(fd.get("phone") ?? ""));
  if (!/^ECH-[0-9A-Z]{6}$/.test(reference) || !phone) return { status: "not_found" };

  const { data, error } = await serviceClient()
    .from("bookings")
    .select(
      "reference,status,service,vehicle_name,start_at,end_at,pickup_location,pickup_address,return_location,return_address,estimated_total_kz,days",
    )
    .eq("reference", reference)
    .eq("customer_phone", phone)
    .maybeSingle();
  if (error) console.error("lookupBooking:", error.message);
  if (!data) return { status: "not_found" };
  return { status: "found", booking: data as PublicBooking };
}
