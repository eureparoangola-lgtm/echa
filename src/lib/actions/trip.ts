"use server";
import { after } from "next/server";
import { revalidatePath } from "next/cache";
import { getCustomer } from "../auth.ts";
import { storePhoto } from "../files.ts";
import { validCoord } from "../geo.ts";
import { notifyCustomerTrip, notifyStaffSos } from "../push.ts";
import { serviceRoleConfigured } from "../supabase/config.ts";
import { serviceClient, userClient } from "../supabase/server.ts";

const SHOTS = ["front", "back", "left", "right", "odometer", "fuel", "other"] as const;
const STAGES = ["pickup", "return"] as const;
const SOS_KINDS = ["flat_tyre", "accident", "breakdown", "replacement", "other"] as const;

/** Customer adds a photo to the digital inspection of their own booking. */
export async function uploadInspection(fd: FormData): Promise<{ ok: boolean }> {
  const me = await getCustomer();
  if (!me || !serviceRoleConfigured()) return { ok: false };
  const bookingId = String(fd.get("bookingId") ?? "");
  const stage = String(fd.get("stage") ?? "");
  const shot = String(fd.get("shot") ?? "");
  if (!STAGES.includes(stage as never) || !SHOTS.includes(shot as never)) return { ok: false };
  // Row-level security: the customer only sees their own bookings.
  const { data: booking } = await (await userClient()).from("bookings").select("id").eq("id", bookingId).maybeSingle();
  if (!booking) return { ok: false };
  const path = await storePhoto(fd.get("photo"), `inspections/${booking.id}`);
  if (!path) return { ok: false };
  const { error } = await serviceClient().from("inspections").insert({ booking_id: booking.id, stage, shot, path, taken_by: "customer" });
  if (error) console.error("uploadInspection:", error.message);
  revalidatePath("/[locale]/app/viagens", "page");
  return { ok: !error };
}

/**
 * SOS 24/24: records the alert (location, booking, problem) and alerts staff by push.
 * The app also opens WhatsApp or the phone, which work even when this fails.
 */
export async function sendSos(input: { kind: string; lat?: number | null; lng?: number | null; bookingId?: string | null }): Promise<{ ok: boolean }> {
  if (!serviceRoleConfigured() || !SOS_KINDS.includes(input.kind as never)) return { ok: false };
  const me = await getCustomer();
  const db = serviceClient();
  const hasCoord = validCoord(input.lat, input.lng);

  let booking: { id: string; reference: string; vehicle_plate: string | null; vehicle_name: string | null } | null = null;
  if (me && input.bookingId) {
    const { data } = await (await userClient())
      .from("bookings")
      .select("id, reference, vehicle_plate, vehicle_name")
      .eq("id", input.bookingId)
      .maybeSingle();
    booking = data;
  }
  // A few alerts per person per 10 minutes is plenty; more is noise.
  if (me) {
    const since = new Date(Date.now() - 10 * 60 * 1000).toISOString();
    const { count } = await db.from("sos_events").select("id", { count: "exact", head: true }).eq("user_id", me.id).gte("created_at", since);
    if ((count ?? 0) >= 5) return { ok: true };
  }
  const { error } = await db.from("sos_events").insert({
    booking_id: booking?.id ?? null,
    user_id: me?.id ?? null,
    kind: input.kind,
    lat: hasCoord ? input.lat : null,
    lng: hasCoord ? input.lng : null,
    phone: me?.phone ?? null,
  });
  if (error) {
    console.error("sendSos:", error.message);
    return { ok: false };
  }
  after(() =>
    notifyStaffSos({
      kind: input.kind,
      reference: booking?.reference ?? null,
      plate: booking?.vehicle_plate ?? null,
      phone: me?.phone ?? null,
    }),
  );
  return { ok: true };
}

// ---- Driver link (no account: the secret token in the link is the key) ----------------------

async function bookingForToken(token: string) {
  if (!/^[A-Za-z0-9_-]{32,80}$/.test(token) || !serviceRoleConfigured()) return null;
  const db = serviceClient();
  const { data: link } = await db.from("driver_links").select("booking_id").eq("token", token).maybeSingle();
  if (!link) return null;
  const { data } = await db
    .from("bookings")
    .select("id, reference, user_id, status, trip_stage, handover_code")
    .eq("id", link.booking_id)
    .maybeSingle();
  return data;
}

/** The driver's phone reports where the car is. */
export async function driverLocation(token: string, lat: number, lng: number): Promise<{ ok: boolean }> {
  if (!validCoord(lat, lng)) return { ok: false };
  const b = await bookingForToken(token);
  if (!b || b.status === "completed" || b.status === "cancelled") return { ok: false };
  const { error } = await serviceClient()
    .from("bookings")
    .update({ driver_lat: lat, driver_lng: lng, driver_seen_at: new Date().toISOString() })
    .eq("id", b.id);
  return { ok: !error };
}

/**
 * The driver moves the trip on: on the way, handed over (needs the customer's 6-digit code),
 * or returned. The customer gets a notification.
 */
export async function driverStage(token: string, stage: string, code?: string): Promise<{ ok: boolean; error?: "code" }> {
  const b = await bookingForToken(token);
  if (!b || b.status === "cancelled") return { ok: false };
  const update: Record<string, unknown> = {};
  if (stage === "en_route") {
    update.trip_stage = "en_route";
  } else if (stage === "delivered") {
    if (!b.handover_code || String(code ?? "").trim() !== b.handover_code) return { ok: false, error: "code" };
    update.trip_stage = "delivered";
    update.handed_over_at = new Date().toISOString();
    update.status = "in_progress";
  } else if (stage === "returned") {
    update.trip_stage = "returned";
  } else {
    return { ok: false };
  }
  const { error } = await serviceClient().from("bookings").update(update).eq("id", b.id);
  if (error) {
    console.error("driverStage:", error.message);
    return { ok: false };
  }
  if (b.user_id) {
    const userId = b.user_id as string;
    after(() => notifyCustomerTrip({ userId, reference: b.reference, stage: stage as "en_route" | "delivered" | "returned" }));
  }
  revalidatePath(`/[locale]/motorista/[token]`, "page");
  return { ok: true };
}

/** The driver adds an inspection photo at handover or return. */
export async function driverInspection(fd: FormData): Promise<{ ok: boolean }> {
  const b = await bookingForToken(String(fd.get("token") ?? ""));
  if (!b) return { ok: false };
  const stage = String(fd.get("stage") ?? "");
  const shot = String(fd.get("shot") ?? "");
  if (!STAGES.includes(stage as never) || !SHOTS.includes(shot as never)) return { ok: false };
  const path = await storePhoto(fd.get("photo"), `inspections/${b.id}`);
  if (!path) return { ok: false };
  const { error } = await serviceClient().from("inspections").insert({ booking_id: b.id, stage, shot, path, taken_by: "driver" });
  return { ok: !error };
}
