"use server";
import { revalidatePath } from "next/cache";
import { getCustomer } from "../auth.ts";
import { normalizePhone } from "../format.ts";
import { notifyTest, pushConfigured } from "../push.ts";
import { serviceRoleConfigured } from "../supabase/config.ts";
import { serviceClient, userClient } from "../supabase/server.ts";
import { TRIP_MODES, type TripMode } from "../types.ts";
import { bookingSchema } from "../booking.ts";
import { storePhoto } from "../files.ts";

/** Called right after the phone code is verified. Creates the profile if needed. */
export async function afterSignIn(locale: string): Promise<{ needsName: boolean }> {
  const me = await getCustomer();
  if (!me) return { needsName: false };
  const db = await userClient();
  const loc = locale === "en" ? "en" : "pt";
  const { data } = await db.from("profiles").select("full_name").eq("id", me.id).maybeSingle();
  if (!data) {
    await db.from("profiles").insert({ id: me.id, phone: me.phone ? normalizePhone(me.phone) : null, locale: loc });
  }
  return { needsName: !data?.full_name };
}

export async function saveName(name: string): Promise<{ ok: boolean }> {
  const clean = name.trim().replace(/\s+/g, " ");
  if (clean.length < 2 || clean.length > 120) return { ok: false };
  const me = await getCustomer();
  if (!me) return { ok: false };
  const db = await userClient();
  const { error } = await db.from("profiles").upsert({ id: me.id, full_name: clean, phone: me.phone });
  if (error) console.error("saveName:", error.message);
  revalidatePath("/[locale]", "layout");
  return { ok: !error };
}

export async function signOutCustomer() {
  const db = await userClient();
  await db.auth.signOut();
  revalidatePath("/[locale]", "layout");
}

type SubscriptionJSON = { endpoint?: string; keys?: { p256dh?: string; auth?: string } };

/** Stores this browser's push subscription for the signed-in user. */
export async function savePushSubscription(sub: SubscriptionJSON, locale: string, userAgent: string): Promise<{ ok: boolean }> {
  const me = await getCustomer();
  if (!me || !serviceRoleConfigured()) return { ok: false };
  const endpoint = sub.endpoint;
  const p256dh = sub.keys?.p256dh;
  const auth = sub.keys?.auth;
  if (!endpoint || !/^https:\/\//.test(endpoint) || endpoint.length > 1000 || !p256dh || !auth) return { ok: false };
  // The same browser may have been used by someone else before: the endpoint moves to the current user.
  const { error } = await serviceClient()
    .from("push_subscriptions")
    .upsert(
      { user_id: me.id, endpoint, p256dh, auth, locale: locale === "en" ? "en" : "pt", user_agent: userAgent.slice(0, 300) },
      { onConflict: "endpoint" },
    );
  if (error) console.error("savePushSubscription:", error.message);
  return { ok: !error };
}

export async function deletePushSubscription(endpoint: string): Promise<void> {
  const db = await userClient();
  await db.from("push_subscriptions").delete().eq("endpoint", endpoint);
}

export async function sendTestNotification(): Promise<{ sent: number }> {
  const me = await getCustomer();
  if (!me || !pushConfigured()) return { sent: 0 };
  return { sent: await notifyTest(me.id) };
}

/** Saves the trip mode chosen in the app on the profile, so it follows the customer to new phones. */
export async function saveTripMode(mode: string): Promise<{ ok: boolean }> {
  if (!TRIP_MODES.includes(mode as TripMode)) return { ok: false };
  const me = await getCustomer();
  if (!me) return { ok: false };
  const db = await userClient();
  const { error } = await db.from("profiles").update({ trip_mode: mode }).eq("id", me.id);
  if (error) console.error("saveTripMode:", error.message);
  return { ok: !error };
}

/** Adds or removes a vehicle from the customer's favourites. Returns the new state. */
export async function toggleFavorite(slug: string): Promise<{ ok: boolean; favorite: boolean }> {
  if (!/^[a-z0-9-]{2,80}$/.test(slug)) return { ok: false, favorite: false };
  const me = await getCustomer();
  if (!me) return { ok: false, favorite: false };
  const db = await userClient();
  const { data } = await db.from("profiles").select("favorites").eq("id", me.id).maybeSingle();
  const current: string[] = Array.isArray(data?.favorites) ? data.favorites : [];
  const favorite = !current.includes(slug);
  const next = favorite ? [...current, slug].slice(-50) : current.filter((s) => s !== slug);
  const { error } = await db.from("profiles").update({ favorites: next }).eq("id", me.id);
  if (error) console.error("toggleFavorite:", error.message);
  revalidatePath("/[locale]/app/perfil", "page");
  return { ok: !error, favorite: error ? !favorite : favorite };
}

const ADDRESS_LABELS = ["home", "office", "airport", "hotel", "other"] as const;

/** Saves the customer's frequent addresses (at most 8). */
export async function saveAddresses(list: { label: string; address: string }[]): Promise<{ ok: boolean }> {
  const me = await getCustomer();
  if (!me || !Array.isArray(list)) return { ok: false };
  const clean = list
    .slice(0, 8)
    .map((a) => ({
      label: ADDRESS_LABELS.includes(a?.label as never) ? a.label : "other",
      address: String(a?.address ?? "").trim().slice(0, 200),
    }))
    .filter((a) => a.address.length >= 3);
  const { error } = await (await userClient()).from("profiles").update({ addresses: clean }).eq("id", me.id);
  if (error) console.error("saveAddresses:", error.message);
  revalidatePath("/[locale]/app", "layout");
  return { ok: !error };
}

/** Saves company billing profiles for corporate invoices (at most 5). */
export async function saveBilling(list: { company: string; nif: string }[]): Promise<{ ok: boolean }> {
  const me = await getCustomer();
  if (!me || !Array.isArray(list)) return { ok: false };
  const clean = list
    .slice(0, 5)
    .map((b) => ({ company: String(b?.company ?? "").trim().slice(0, 160), nif: String(b?.nif ?? "").replace(/\s/g, "").slice(0, 20) }))
    .filter((b) => b.company.length >= 2 && /^[0-9A-Za-z]{5,20}$/.test(b.nif));
  const { error } = await (await userClient()).from("profiles").update({ billing: clean }).eq("id", me.id);
  if (error) console.error("saveBilling:", error.message);
  revalidatePath("/[locale]/app", "layout");
  return { ok: !error };
}

/** Saves chauffeur preferences, used as defaults for each booking with a driver. */
export async function savePreferences(p: Record<string, unknown>): Promise<{ ok: boolean }> {
  const me = await getCustomer();
  if (!me) return { ok: false };
  const parsed = bookingSchema.shape.preferences.safeParse(p);
  if (!parsed.success) return { ok: false };
  const { error } = await (await userClient()).from("profiles").update({ preferences: parsed.data ?? null }).eq("id", me.id);
  if (error) console.error("savePreferences:", error.message);
  revalidatePath("/[locale]/app", "layout");
  return { ok: !error };
}

/** Uploads an ID card, passport or driving licence photo for the team to verify. */
export async function uploadDocument(fd: FormData): Promise<{ ok: boolean }> {
  const me = await getCustomer();
  if (!me || !serviceRoleConfigured()) return { ok: false };
  const kind = String(fd.get("kind") ?? "");
  if (!["id_card", "passport", "licence"].includes(kind)) return { ok: false };
  const path = await storePhoto(fd.get("photo"), `documents/${me.id}`);
  if (!path) return { ok: false };
  const { error } = await serviceClient().from("customer_documents").insert({ user_id: me.id, kind, path });
  if (error) console.error("uploadDocument:", error.message);
  revalidatePath("/[locale]/app/perfil", "page");
  return { ok: !error };
}
