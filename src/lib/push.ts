import "server-only";
import * as webpush from "web-push";
import { getTranslations } from "next-intl/server";
import { BUSINESS } from "./business.ts";
import { formatDateTime } from "./format.ts";
import { serviceRoleConfigured } from "./supabase/config.ts";
import { serviceClient } from "./supabase/server.ts";
import type { BookingStatus, Service } from "./types.ts";

export function pushConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) && serviceRoleConfigured();
}

type Message = { title: string; body: string; url: string; tag?: string };
type Sub = { endpoint: string; p256dh: string; auth: string; locale: "pt" | "en" };

let vapidSet = false;
function setup() {
  if (vapidSet) return;
  webpush.setVapidDetails(
    process.env.VAPID_SUBJECT || `mailto:${BUSINESS.email}`,
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!,
    process.env.VAPID_PRIVATE_KEY!,
  );
  vapidSet = true;
}

/** Sends one message per subscription, in the subscription's language. Removes dead subscriptions. */
async function send(subs: Sub[], build: (locale: "pt" | "en") => Promise<Message>): Promise<number> {
  if (!pushConfigured() || subs.length === 0) return 0;
  setup();
  const db = serviceClient();
  const cache = new Map<string, Message>();
  let sent = 0;
  await Promise.all(
    subs.map(async (s) => {
      const msg = cache.get(s.locale) ?? (await build(s.locale));
      cache.set(s.locale, msg);
      try {
        await webpush.sendNotification(
          { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
          JSON.stringify(msg),
          { TTL: 24 * 3600, urgency: "high" },
        );
        sent++;
      } catch (err) {
        const code = (err as { statusCode?: number }).statusCode;
        if (code === 404 || code === 410) {
          await db.from("push_subscriptions").delete().eq("endpoint", s.endpoint);
        } else {
          console.error("push failed:", code, (err as Error).message);
        }
      }
    }),
  );
  return sent;
}

async function subscriptionsFor(userIds: string[]): Promise<Sub[]> {
  if (userIds.length === 0) return [];
  const { data, error } = await serviceClient()
    .from("push_subscriptions")
    .select("endpoint,p256dh,auth,locale")
    .in("user_id", userIds);
  if (error) console.error("push subscriptions:", error.message);
  return (data ?? []) as Sub[];
}

const localePath = (locale: string, path: string) => (locale === "pt" ? path : `/${locale}${path}`);

export async function notifyStaffNewBooking(b: {
  reference: string;
  name: string;
  service: Service;
  startAt: Date;
}) {
  if (!pushConfigured()) return;
  const { data: staff } = await serviceClient().from("staff").select("user_id");
  const subs = await subscriptionsFor((staff ?? []).map((s) => s.user_id as string));
  await send(subs, async (locale) => {
    const t = await getTranslations({ locale });
    return {
      title: t("push.newBookingTitle", { reference: b.reference }),
      body: t("push.newBookingBody", {
        name: b.name,
        service: t(`services.${b.service}`),
        date: formatDateTime(b.startAt.toISOString(), locale),
      }),
      url: localePath(locale, `/admin?status=requested`),
      tag: `new-${b.reference}`,
    };
  });
}

export async function notifyCustomerStatus(b: { userId: string; reference: string; status: BookingStatus }) {
  if (!pushConfigured()) return;
  const subs = await subscriptionsFor([b.userId]);
  await send(subs, async (locale) => {
    const t = await getTranslations({ locale });
    return {
      title: t("push.statusTitle", { reference: b.reference }),
      body: t(`push.status.${b.status}`),
      url: localePath(locale, `/app/viagens?ref=${b.reference}`),
      tag: `booking-${b.reference}`,
    };
  });
}

export async function notifyTest(userId: string): Promise<number> {
  const subs = await subscriptionsFor([userId]);
  return send(subs, async (locale) => {
    const t = await getTranslations({ locale });
    return { title: t("push.testTitle"), body: t("push.testBody"), url: localePath(locale, "/app/perfil") };
  });
}

export async function notifyCustomerTrip(b: { userId: string; reference: string; stage: "en_route" | "delivered" | "returned" }) {
  if (!pushConfigured()) return;
  const subs = await subscriptionsFor([b.userId]);
  await send(subs, async (locale) => {
    const t = await getTranslations({ locale });
    return {
      title: t("push.statusTitle", { reference: b.reference }),
      body: t(`push.trip.${b.stage}`),
      url: localePath(locale, `/app/viagens?ref=${b.reference}`),
      tag: `trip-${b.reference}`,
    };
  });
}

export async function notifyStaffSos(s: { kind: string; reference: string | null; plate: string | null; phone: string | null }) {
  if (!pushConfigured()) return;
  const { data: staff } = await serviceClient().from("staff").select("user_id");
  const subs = await subscriptionsFor((staff ?? []).map((x) => x.user_id as string));
  await send(subs, async (locale) => {
    const t = await getTranslations({ locale });
    return {
      title: t("push.sosTitle", { kind: t(`app.sos.kinds.${s.kind}`) }),
      body: [s.reference, s.plate, s.phone].filter(Boolean).join(" · ") || t("push.sosBody"),
      url: localePath(locale, "/admin#sos"),
      tag: `sos-${Date.now()}`,
    };
  });
}
