import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Check, KeyRound, Camera, Phone, MessageCircle, PartyPopper } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { getCustomer } from "@/lib/auth";
import { getFleet } from "@/lib/fleet";
import { signedUrls } from "@/lib/files";
import { formatDateTime, formatKz } from "@/lib/format";
import { supabaseConfigured, serviceRoleConfigured } from "@/lib/supabase/config";
import { userClient } from "@/lib/supabase/server";
import { whatsappTo } from "@/lib/whatsapp";
import { uploadInspection } from "@/lib/actions/trip";
import type { Booking } from "@/lib/types";
import { PhoneLogin } from "@/components/PhoneLogin";
import { NotificationToggle } from "@/components/NotificationToggle";
import { StatusBadge } from "@/components/StatusBadge";
import { TripLive } from "@/components/app/TripLive";
import { SosButton } from "@/components/app/SosButton";
import { InspectionCapture, type InspectionPhoto } from "@/components/app/InspectionCapture";

const ACTIVE = ["requested", "confirmed", "paid", "in_progress"];

function stageOf(b: Booking): "booked" | "en_route" | "on_trip" | "done" {
  if (b.status === "completed" || b.status === "cancelled" || b.trip_stage === "returned") return "done";
  if (b.status === "in_progress" || b.trip_stage === "delivered") return "on_trip";
  if (b.trip_stage === "en_route") return "en_route";
  return "booked";
}

export default async function Trips({ params, searchParams }: PageProps<"/[locale]/app/viagens">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const sp = await searchParams;
  const t = await getTranslations();
  const me = supabaseConfigured() ? await getCustomer() : null;

  if (!me) {
    return (
      <div className="px-5 pt-[calc(env(safe-area-inset-top)+1.25rem)]">
        <h1 className="text-3xl font-black">{t("tabs.trips")}</h1>
        <p className="mt-1 text-white/60">{t("app.trip.signedOut")}</p>
        {supabaseConfigured() ? (
          <div className="mt-5 rounded-3xl bg-white p-5 text-ink"><PhoneLogin compact /></div>
        ) : (
          <Link href="/reserva" className="a-btn mt-6 w-full">{t("nav.manage")}</Link>
        )}
        <div className="mt-6 flex justify-center"><SosButton defaultOpen={sp.sos === "1"} /></div>
      </div>
    );
  }

  const db = await userClient();
  const { data } = await db.from("bookings").select("*").eq("user_id", me.id).order("start_at", { ascending: false }).limit(40);
  const bookings = (data ?? []) as Booking[];
  const ref = typeof sp.ref === "string" ? sp.ref : null;
  const upcoming = bookings.filter((b) => ACTIVE.includes(b.status)).sort((a, b) => a.start_at.localeCompare(b.start_at));
  // A trip in motion (car on its way or handed over) comes first, the most recently updated one.
  const moving = upcoming
    .filter((b) => b.trip_stage === "en_route" || b.trip_stage === "delivered" || b.status === "in_progress")
    .sort((a, b) => (b.driver_seen_at ?? b.handed_over_at ?? "").localeCompare(a.driver_seen_at ?? a.handed_over_at ?? ""));
  const current = bookings.find((b) => b.reference === ref) ?? moving[0] ?? upcoming[0] ?? null;
  const others = bookings.filter((b) => b.id !== current?.id);
  const fleet = await getFleet();

  let photos: InspectionPhoto[] = [];
  if (current && serviceRoleConfigured()) {
    const { data: rows } = await db.from("inspections").select("stage, shot, path, taken_by, created_at").eq("booking_id", current.id).order("created_at");
    const urls = await signedUrls((rows ?? []).map((r) => r.path));
    photos = (rows ?? []).map((r, i) => ({ stage: r.stage, shot: r.shot, url: urls[i], at: r.created_at, by: r.taken_by }));
  }

  const stage = current ? stageOf(current) : "booked";
  const steps = ["booked", "en_route", "on_trip"] as const;
  const stepIndex = stage === "done" ? 3 : steps.indexOf(stage);
  const vehicle = current?.vehicle_slug ? fleet.find((v) => v.slug === current.vehicle_slug) : null;

  return (
    <div className="pt-[calc(env(safe-area-inset-top)+0.75rem)]">
      <header className="flex items-center gap-3 px-5 pb-3">
        <Image src="/brand/logo.webp" alt="" width={30} height={36} />
        <span className="font-black tracking-wider">E.CHABANGO</span>
        <span className="rounded-lg border border-white/15 px-2 py-0.5 text-xs text-white/70">{t("tabs.trips")}</span>
      </header>

      {sp.new === "1" && current && (
        <div className="mx-5 mb-3 rounded-3xl border border-emerald-400/30 bg-emerald-400/10 p-4">
          <p className="flex items-center gap-2 font-black text-emerald-200"><PartyPopper size={18} /> {t("app.trip.booked", { reference: current.reference })}</p>
          <p className="mt-1 text-sm text-white/70">{t("confirmation.next1")}</p>
          <div className="mt-3"><NotificationToggle hint="customer" dark /></div>
        </div>
      )}

      {!current ? (
        <div className="px-5 py-10 text-center">
          <p className="text-white/60">{t("account.empty")}</p>
          <Link href="/app/frota" className="a-btn mt-6">{t("common.seeFleet")}</Link>
          <div className="mt-6 flex justify-center"><SosButton defaultOpen={sp.sos === "1"} /></div>
        </div>
      ) : (
        <>
          <TripLive
            driver={current.driver_lat != null && current.driver_lng != null ? { lat: current.driver_lat, lng: current.driver_lng } : null}
            stage={stage}
            live={stage === "en_route" || stage === "on_trip"}
            sos={<SosButton defaultOpen={sp.sos === "1"} bookingId={current.id} reference={current.reference} plate={current.vehicle_plate} vehicle={current.vehicle_name} />}
          />

          <section className="relative -mt-6 rounded-t-[2rem] border-t border-white/10 bg-night px-5 pt-3">
            <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-white/20" />
            <div className="flex items-start justify-between gap-3">
              <h1 className="text-2xl font-black leading-tight">{t(`app.trip.title.${stage}`)}</h1>
              <StatusBadge status={current.status} />
            </div>
            <p className="mt-1 text-cyan">
              {current.convoy?.length ? current.convoy.map((c) => `${c.qty}× ${c.name}`).join(", ") : (current.vehicle_name ?? t("booking.anyVehicle"))}
              {current.vehicle_plate && <span className="text-white/60"> · {current.vehicle_plate}</span>}
            </p>
            <p className="text-sm text-white/55">
              <span className="font-mono">{current.reference}</span> · {formatDateTime(current.start_at, locale)} → {formatDateTime(current.end_at, locale)}
            </p>

            {current.driver_name ? (
              <div className="a-card mt-4 flex items-center gap-4 border-cyan/25 p-4">
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-2 border-cyan bg-navy text-xl font-black text-cyan">
                  {current.driver_name.slice(0, 1).toUpperCase()}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold">{current.driver_name}</p>
                  <p className="text-sm text-white/55">{t("app.trip.driverRole")}</p>
                </div>
                {current.driver_phone && (
                  <>
                    <a href={`tel:${current.driver_phone}`} aria-label={t("common.call")} className="flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-white/5 text-cyan"><Phone size={18} /></a>
                    <a href={whatsappTo(current.driver_phone, `E.CHABANGO ${current.reference}`)} target="_blank" rel="noreferrer" aria-label="WhatsApp" className="flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-white/5 text-[#25d366]"><MessageCircle size={18} /></a>
                  </>
                )}
              </div>
            ) : (
              vehicle && (
                <div className="a-card mt-4 flex items-center gap-3 p-3">
                  <Image src={vehicle.image} alt="" width={160} height={96} unoptimized className="h-12 w-20 object-contain" />
                  <p className="text-sm text-white/60">{t("app.trip.driverSoon")}</p>
                </div>
              )
            )}

            <div className="mt-3 grid grid-cols-2 gap-3">
              <details className="a-card group col-span-2 p-4 open:col-span-2">
                <summary className="flex cursor-pointer list-none items-center gap-3">
                  <Camera className="text-cyan" />
                  <span><span className="block font-bold">{t("app.inspection.title")}</span><span className="block text-sm text-white/55">{t("app.inspection.subtitle")}</span></span>
                </summary>
                <div className="mt-4">
                  {serviceRoleConfigured() ? (
                    <InspectionCapture action={uploadInspection} fields={{ bookingId: current.id }} photos={photos} />
                  ) : (
                    <p className="text-sm text-white/55">{t("auth.errors.notConfigured")}</p>
                  )}
                </div>
              </details>
              <div className="a-card col-span-2 flex items-center gap-3 p-4">
                <KeyRound className="text-cyan" />
                <div className="flex-1">
                  <p className="font-bold">{t("app.key.title")}</p>
                  <p className="text-sm text-white/55">{current.handed_over_at ? t("app.key.used", { date: formatDateTime(current.handed_over_at, locale) }) : t("app.key.text")}</p>
                </div>
                {current.handover_code && !current.handed_over_at && stage !== "done" && (
                  <span className="rounded-2xl bg-cyan/15 px-3 py-2 font-mono text-xl font-black tracking-[0.2em] text-cyan">{current.handover_code}</span>
                )}
              </div>
            </div>

            <ol className="mt-6 grid grid-cols-3" aria-label={t("app.trip.progress")}>
              {steps.map((s, i) => {
                const done = i < stepIndex;
                const now = i === stepIndex;
                return (
                  <li key={s} className="relative flex flex-col items-center text-center">
                    {i > 0 && <span className={`absolute right-1/2 top-3.5 h-0.5 w-full ${i <= stepIndex ? "bg-cyan" : "bg-white/15"}`} />}
                    <span className={`relative z-10 flex h-7 w-7 items-center justify-center rounded-full ${done ? "bg-cyan text-night" : now ? "bg-cyan/30 ring-4 ring-cyan/30" : "bg-white/15"}`}>
                      {done ? <Check size={14} strokeWidth={3} /> : <span className={`h-2.5 w-2.5 rounded-full ${now ? "bg-cyan" : "bg-white/30"}`} />}
                    </span>
                    <span className={`mt-2 text-xs font-semibold ${done || now ? "text-cyan" : "text-white/45"}`}>{t(`app.trip.steps.${s}`)}</span>
                  </li>
                );
              })}
            </ol>

            {current.estimated_total_kz != null && (
              <p className="mt-6 text-center text-sm text-white/55">{t("booking.estimatedTotal")}: <span className="font-bold text-white">{formatKz(current.estimated_total_kz, locale)}</span></p>
            )}
          </section>
        </>
      )}

      {others.length > 0 && (
        <section className="mt-8 px-5">
          <h2 className="text-lg font-black">{t("app.trip.history")}</h2>
          <ul className="mt-3 space-y-2">
            {others.map((b) => (
              <li key={b.id}>
                <Link href={{ pathname: "/app/viagens", query: { ref: b.reference } }} className="a-card flex items-center justify-between gap-3 p-4">
                  <span className="min-w-0">
                    <span className="block font-mono text-sm font-black">{b.reference}</span>
                    <span className="block truncate text-sm text-white/60">{b.vehicle_name ?? t(`services.${b.service}`)} · {formatDateTime(b.start_at, locale)}</span>
                  </span>
                  <StatusBadge status={b.status} />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
