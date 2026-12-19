"use server";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { notifyCustomerStatus } from "@/lib/push";
import { serviceClient, userClient } from "@/lib/supabase/server";
import { newDriverToken } from "@/lib/driver";
import { normalizePhone } from "@/lib/format";
import { newHandoverCode } from "@/lib/pricing";
import { BOOKING_STATUSES, type BookingStatus } from "@/lib/types";

// Row-level security on "bookings" only lets staff update, so the user's own client is enough here.

export async function updateBookingStatus(fd: FormData) {
  const id = String(fd.get("id") ?? "");
  const status = String(fd.get("status") ?? "") as BookingStatus;
  if (!id || !BOOKING_STATUSES.includes(status)) return;
  const db = await userClient();
  const { data, error } = await db
    .from("bookings")
    .update({ status })
    .eq("id", id)
    .select("reference, user_id")
    .maybeSingle();
  if (error) console.error("updateBookingStatus:", error.message);
  if (data?.user_id) {
    const { reference, user_id } = data;
    after(() => notifyCustomerStatus({ userId: user_id, reference, status }));
  }
  revalidatePath("/[locale]/admin", "page");
}

export async function updateStaffNotes(fd: FormData) {
  const id = String(fd.get("id") ?? "");
  const notes = String(fd.get("staff_notes") ?? "").slice(0, 4000);
  if (!id) return;
  const db = await userClient();
  const { error } = await db.from("bookings").update({ staff_notes: notes || null }).eq("id", id);
  if (error) console.error("updateStaffNotes:", error.message);
  revalidatePath("/[locale]/admin", "page");
}

export async function signOut() {
  const db = await userClient();
  await db.auth.signOut();
  revalidatePath("/[locale]/admin", "page");
}

async function isStaff(): Promise<boolean> {
  const db = await userClient();
  const { data: auth } = await db.auth.getUser();
  if (!auth.user) return false;
  const { data } = await db.from("staff").select("user_id").eq("user_id", auth.user.id).maybeSingle();
  return data != null;
}

/** Assigns driver and plate, and makes sure the booking has a driver link and a handover code. */
export async function saveDriver(fd: FormData) {
  const id = String(fd.get("id") ?? "");
  if (!id || !(await isStaff())) return;
  const clip = (k: string, n: number) => String(fd.get(k) ?? "").trim().slice(0, n) || null;
  const phone = clip("driver_phone", 30);
  const db = await userClient();
  const { data: current } = await db.from("bookings").select("handover_code").eq("id", id).maybeSingle();
  const { error } = await db
    .from("bookings")
    .update({
      driver_name: clip("driver_name", 80),
      driver_phone: phone ? (normalizePhone(phone) ?? phone) : null,
      vehicle_plate: clip("vehicle_plate", 20)?.toUpperCase() ?? null,
      ...(current?.handover_code ? {} : { handover_code: newHandoverCode() }),
    })
    .eq("id", id);
  if (error) console.error("saveDriver:", error.message);
  const svc = serviceClient();
  const { data: link } = await svc.from("driver_links").select("token").eq("booking_id", id).maybeSingle();
  if (!link) await svc.from("driver_links").insert({ booking_id: id, token: newDriverToken() });
  revalidatePath("/[locale]/admin", "page");
}

export async function markSosHandled(fd: FormData) {
  const id = Number(fd.get("id"));
  if (!Number.isInteger(id)) return;
  const db = await userClient();
  await db.from("sos_events").update({ handled_at: new Date().toISOString() }).eq("id", id);
  revalidatePath("/[locale]/admin", "page");
}

export async function reviewDocument(fd: FormData) {
  const id = Number(fd.get("id"));
  const status = String(fd.get("status") ?? "");
  if (!Number.isInteger(id) || !["verified", "rejected"].includes(status) || !(await isStaff())) return;
  const { error } = await serviceClient().from("customer_documents").update({ status, reviewed_at: new Date().toISOString() }).eq("id", id);
  if (error) console.error("reviewDocument:", error.message);
  revalidatePath("/[locale]/admin", "page");
}
