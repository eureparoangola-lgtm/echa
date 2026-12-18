"use server";
import { revalidatePath } from "next/cache";
import { getCustomer } from "../auth.ts";
import { normalizePhone } from "../format.ts";
import { notifyTest, pushConfigured } from "../push.ts";
import { serviceRoleConfigured } from "../supabase/config.ts";
import { serviceClient, userClient } from "../supabase/server.ts";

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
