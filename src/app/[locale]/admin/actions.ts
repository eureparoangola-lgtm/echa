"use server";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { notifyCustomerStatus } from "@/lib/push";
import { userClient } from "@/lib/supabase/server";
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
