"use client";
import { useActionState, useMemo, useState } from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { createBooking, type BookingState } from "@/app/[locale]/reservar/actions";
import { SERVICES, LOCATIONS, type Service, type Location, type Vehicle } from "@/lib/types";
import { EXTRAS_BY_SERVICE } from "@/lib/extras";
import { estimate } from "@/lib/pricing";
import { defaultRange, fromLuandaInput } from "@/lib/dates";
import { formatKz } from "@/lib/format";
import { whatsappLink } from "@/lib/whatsapp";
import { SERVICE_ICONS } from "./serviceIcons";
import { PhoneLogin } from "./PhoneLogin";
import { ShieldCheck } from "lucide-react";

type Props = {
  fleet: Vehicle[];
  driverFeePerDay: number | null;
  live: boolean;
  /** Signed-in customer. When the app is live, a verified phone is required to book. */
  customer: { name: string; phone: string } | null;
  initial: { service: Service; vehicle: string; start?: string; end?: string };
};

const AIRPORTS: Location[] = ["airport_aiaan", "airport_4fev"];

export function BookingForm({ fleet, driverFeePerDay, live, customer, initial }: Props) {
  const t = useTranslations();
  const locale = useLocale();
  const [state, action, pending] = useActionState<BookingState, FormData>(createBooking, { status: "idle" });

  const [range] = useState(defaultRange);
  const [service, setService] = useState<Service>(initial.service);
  const [vehicleSlug, setVehicleSlug] = useState(initial.vehicle);
  const [start, setStart] = useState(initial.start || range.start);
  const [end, setEnd] = useState(initial.end || range.end);
  const [pickup, setPickup] = useState<Location>(initial.service === "transfer" ? "airport_aiaan" : "address");
  const [sameReturn, setSameReturn] = useState(true);
  const [ret, setRet] = useState<Location>("address");

  const vehicle = fleet.find((v) => v.slug === vehicleSlug) ?? null;
  const needsLogin = live && !customer;
  const vehicleBlocked = service === "self_drive" && vehicle != null && !vehicle.selfDrive;
  const extras = EXTRAS_BY_SERVICE[service];

  const est = useMemo(() => {
    const s = fromLuandaInput(start);
    const e = fromLuandaInput(end);
    if (!s || !e || e <= s) return null;
    return estimate({ vehicle, service, start: s, end: e, driverFeePerDay });
  }, [start, end, vehicle, service, driverFeePerDay]);

  return (
    <form action={action} className="grid gap-8 lg:grid-cols-[1fr_22rem]">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="service" value={service} />
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />

      <div className="space-y-8">
        <fieldset>
          <legend className="mb-3 text-lg font-bold text-navy">{t("booking.stepService")}</legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
            {SERVICES.map((s) => {
              const Icon = SERVICE_ICONS[s];
              const active = s === service;
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() => {
                    setService(s);
                    if (s === "transfer" && !AIRPORTS.includes(pickup)) setPickup("airport_aiaan");
                  }}
                  aria-pressed={active}
                  className={`flex flex-col items-center gap-2 rounded-xl border p-3 text-center text-sm font-semibold transition ${
                    active ? "border-brand bg-brand text-white" : "border-slate-200 text-navy hover:border-brand"
                  }`}
                >
                  <Icon size={22} />
                  {t(`services.${s}`)}
                </button>
              );
            })}
          </div>
          <p className="mt-2 text-sm text-slate-600">{t(`serviceDescriptions.${service}`)}</p>
        </fieldset>

        <fieldset>
          <legend className="mb-3 text-lg font-bold text-navy">{t("booking.stepVehicle")}</legend>
          <select name="vehicle" className="field" value={vehicleSlug} onChange={(e) => setVehicleSlug(e.target.value)}>
            <option value="">{t("booking.anyVehicle")}</option>
            {fleet.map((v) => (
              <option key={v.slug} value={v.slug} disabled={service === "self_drive" && !v.selfDrive}>
                {v.name} · {t(`categories.${v.category}`)} ·{" "}
                {v.pricePerDay != null ? `${formatKz(v.pricePerDay, locale)}/${t("common.perDay")}` : t("common.onRequest")}
              </option>
            ))}
          </select>
          {vehicleBlocked && <p className="mt-2 text-sm text-red-600">{t("booking.vehicleNotSelfDrive")}</p>}
          {vehicle && (
            <div className="mt-3 flex items-center gap-4 rounded-xl bg-mist p-3">
              <Image src={vehicle.image} alt={vehicle.name} width={140} height={84} className="h-16 w-28 object-contain" />
              <div className="text-sm">
                <p className="font-bold text-navy">{vehicle.name}</p>
                <p className="text-slate-600">
                  {t("common.seats", { count: vehicle.seats })} · {t("common.bags", { count: vehicle.bags })}
                </p>
              </div>
            </div>
          )}
        </fieldset>

        <fieldset className="grid gap-4 sm:grid-cols-2">
          <legend className="mb-3 text-lg font-bold text-navy">{t("booking.stepWhen")}</legend>
          <label>
            <span className="label">{t("booking.start")}</span>
            <input type="datetime-local" name="start" className="field" value={start} onChange={(e) => setStart(e.target.value)} required />
          </label>
          <label>
            <span className="label">{t("booking.end")}</span>
            <input type="datetime-local" name="end" className="field" value={end} min={start} onChange={(e) => setEnd(e.target.value)} required />
          </label>
          <label className="sm:col-span-2">
            <span className="label">{t("booking.pickup")}</span>
            <select name="pickupLocation" className="field" value={pickup} onChange={(e) => setPickup(e.target.value as Location)}>
              {LOCATIONS.map((l) => (
                <option key={l} value={l}>{t(`locations.${l}`)}</option>
              ))}
            </select>
          </label>
          {pickup === "address" && (
            <label className="sm:col-span-2">
              <span className="label">{t("booking.address")}</span>
              <input name="pickupAddress" className="field" placeholder={t("booking.addressPlaceholder")} required maxLength={300} />
            </label>
          )}
          {AIRPORTS.includes(pickup) && (
            <label className="sm:col-span-2">
              <span className="label">{t("booking.flight")}</span>
              <input name="flightNumber" className="field uppercase" placeholder="DT 652" maxLength={12} />
              <span className="mt-1 block text-xs text-slate-500">{t("booking.flightHint")}</span>
            </label>
          )}
          <label className="flex items-center gap-2 text-sm sm:col-span-2">
            <input type="checkbox" name="sameReturn" checked={sameReturn} onChange={(e) => setSameReturn(e.target.checked)} className="h-4 w-4 accent-brand" />
            {t("booking.sameAsPickup")}
          </label>
          {!sameReturn && (
            <>
              <label className="sm:col-span-2">
                <span className="label">{t("booking.return")}</span>
                <select name="returnLocation" className="field" value={ret} onChange={(e) => setRet(e.target.value as Location)}>
                  {LOCATIONS.map((l) => (
                    <option key={l} value={l}>{t(`locations.${l}`)}</option>
                  ))}
                </select>
              </label>
              {ret === "address" && (
                <label className="sm:col-span-2">
                  <span className="label">{t("booking.address")}</span>
                  <input name="returnAddress" className="field" placeholder={t("booking.addressPlaceholder")} required maxLength={300} />
                </label>
              )}
            </>
          )}
          {extras.length > 0 && (
            <div className="sm:col-span-2">
              <span className="label">{t("booking.extras")}</span>
              <div className="flex flex-wrap gap-2">
                {extras.map((x) => (
                  <label key={x} className="chip cursor-pointer gap-2 border-slate-300 has-[:checked]:border-brand has-[:checked]:bg-brand/10 has-[:checked]:text-brand">
                    <input type="checkbox" name="extras" value={x} className="accent-brand" />
                    {t(`extras.${x}`)}
                  </label>
                ))}
              </div>
            </div>
          )}
        </fieldset>

        <fieldset className="grid gap-4 sm:grid-cols-2">
          <legend className="mb-3 text-lg font-bold text-navy">{t("booking.stepYou")}</legend>
          {needsLogin ? (
            <div className="rounded-2xl border border-brand/30 bg-brand/5 p-4 sm:col-span-2">
              <p className="font-bold text-navy">{t("booking.verifyTitle")}</p>
              <p className="mb-2 text-sm text-slate-600">{t("booking.verifyText")}</p>
              <PhoneLogin compact />
            </div>
          ) : (
            <>
              <label className="sm:col-span-2">
                <span className="label">{t("booking.name")}</span>
                <input name="name" className="field" autoComplete="name" defaultValue={customer?.name ?? ""} required minLength={2} maxLength={120} />
              </label>
              {customer ? (
                <p className="flex items-center gap-2 text-sm font-medium text-emerald-700 sm:col-span-2">
                  <ShieldCheck size={18} /> {t("booking.verifiedAs", { phone: customer.phone })}
                  <input type="hidden" name="phone" value={customer.phone} />
                </p>
              ) : (
                <label>
                  <span className="label">{t("booking.phone")}</span>
                  <input name="phone" type="tel" className="field" autoComplete="tel" placeholder="9XX XXX XXX" required maxLength={30} />
                  <span className="mt-1 block text-xs text-slate-500">{t("booking.phoneHint")}</span>
                </label>
              )}
            </>
          )}
          <label>
            <span className="label">{t("booking.email")}</span>
            <input name="email" type="email" className="field" autoComplete="email" maxLength={200} />
          </label>
          <label>
            <span className="label">{t("booking.company")}</span>
            <input name="company" className="field" autoComplete="organization" maxLength={160} />
          </label>
          <label>
            <span className="label">{t("booking.nif")}</span>
            <input name="nif" className="field" maxLength={20} />
          </label>
          <label className="sm:col-span-2">
            <span className="label">{t("booking.notes")}</span>
            <textarea name="notes" rows={3} className="field" placeholder={t("booking.notesPlaceholder")} maxLength={2000} />
          </label>
          <label className="flex items-start gap-2 text-sm text-slate-700 sm:col-span-2">
            <input type="checkbox" name="consent" required className="mt-1 h-4 w-4 accent-brand" />
            {t("booking.consent")}
          </label>
        </fieldset>
      </div>

      <aside className="lg:sticky lg:top-24 lg:self-start">
        <div className="card p-5">
          <h2 className="text-lg font-bold text-navy">{t("booking.summary")}</h2>
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-slate-600">{t("manage.service")}</dt>
              <dd className="text-right font-medium">{t(`services.${service}`)}</dd>
            </div>
            {est && (
              <div className="flex justify-between gap-4">
                <dt className="text-slate-600">{t("manage.when")}</dt>
                <dd className="font-medium">{t("booking.days", { count: est.days })}</dd>
              </div>
            )}
            <div className="flex justify-between gap-4">
              <dt className="text-slate-600">{t("booking.vehicleLine")}</dt>
              <dd className="text-right font-medium">
                {est?.vehicleTotal != null ? formatKz(est.vehicleTotal, locale) : t("common.toConfirm")}
              </dd>
            </div>
            {service !== "self_drive" && (
              <div className="flex justify-between gap-4">
                <dt className="text-slate-600">{t("booking.driverLine")}</dt>
                <dd className="text-right font-medium">
                  {est?.driverTotal != null ? formatKz(est.driverTotal, locale) : t("common.toConfirm")}
                </dd>
              </div>
            )}
            <div className="flex justify-between gap-4 border-t border-slate-200 pt-3 text-base">
              <dt className="font-bold text-navy">{t("booking.estimatedTotal")}</dt>
              <dd className="font-black text-navy">
                {est?.total != null ? formatKz(est.total, locale) : t("common.toConfirm")}
              </dd>
            </div>
          </dl>
          <p className="mt-3 text-xs text-slate-500">
            {est?.needsQuote ? t("booking.quoteNote") : t("booking.estimateNote")}
          </p>

          {state.status === "error" && (
            <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
              {t(`booking.errors.${state.error}`)}
            </p>
          )}

          {state.status === "demo" ? (
            <a href={whatsappLink(state.whatsappText)} target="_blank" rel="noreferrer" className="btn-whatsapp mt-5 w-full">
              {t("booking.sendWhatsapp")}
            </a>
          ) : (
            <button type="submit" disabled={pending || vehicleBlocked || needsLogin} className="btn-primary mt-5 w-full">
              {pending ? t("booking.submitting") : t("booking.submit")}
            </button>
          )}
          {!live && <p className="mt-2 text-center text-xs text-slate-500">{t("booking.demoNote")}</p>}
        </div>
      </aside>
    </form>
  );
}
