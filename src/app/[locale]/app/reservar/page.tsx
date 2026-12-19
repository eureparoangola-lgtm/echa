import { setRequestLocale } from "next-intl/server";
import { getFleet } from "@/lib/fleet";
import { driverFeePerDay } from "@/lib/business";
import { serviceRoleConfigured } from "@/lib/supabase/config";
import { getCustomer } from "@/lib/auth";
import { getProfile } from "@/lib/profile";
import { getTripMode } from "@/lib/mode";
import { MODE_CONFIG } from "@/lib/trip-modes";
import { EXTRAS_LIST } from "@/lib/extras";
import { SERVICES, type Service } from "@/lib/types";
import { Checkout } from "@/components/app/Checkout";

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export default async function AppCheckout({ params, searchParams }: PageProps<"/[locale]/app/reservar">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const sp = await searchParams;
  const live = serviceRoleConfigured();
  const [fleet, me] = await Promise.all([getFleet(), live ? getCustomer() : null]);
  const profile = await getProfile(me);
  const mode = (await getTripMode()) ?? profile.tripMode;

  const vehicle = fleet.find((v) => v.slug === one(sp.vehicle))?.slug ?? "";
  const requested = one(sp.service);
  const service: Service = SERVICES.includes(requested as Service) ? (requested as Service) : mode ? MODE_CONFIG[mode].service : "self_drive";
  const extrasParam = one(sp.extras);
  const extras = extrasParam
    ? extrasParam.split(",").filter((x) => (EXTRAS_LIST as readonly string[]).includes(x))
    : mode ? MODE_CONFIG[mode].extras : [];
  const convoy = one(sp.convoy)
    .split(",")
    .map((p) => p.split(":"))
    .filter(([slug, qty]) => fleet.some((v) => v.slug === slug) && Number(qty) >= 1)
    .map(([slug, qty]) => ({ slug, qty: Math.min(10, Math.floor(Number(qty))) }))
    .slice(0, 12);
  const when = ["today", "tomorrow", "weekend"].includes(one(sp.when)) ? one(sp.when) : null;

  return (
    <Checkout
      fleet={fleet}
      driverFeePerDay={driverFeePerDay()}
      live={live}
      customer={me ? { name: me.fullName ?? "", phone: me.phone ?? "" } : null}
      billing={profile.billing}
      addresses={profile.addresses}
      preferences={profile.preferences}
      mode={mode}
      initial={{ service, vehicle, extras, convoy, note: one(sp.note).slice(0, 500), when }}
    />
  );
}
