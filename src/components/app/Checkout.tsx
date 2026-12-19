"use client";
import { useActionState, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { ArrowLeft, CalendarDays, Lock, MapPin, Minus, Plus, ShieldCheck, Smartphone, Landmark, CreditCard, Users, Cog, Briefcase } from "lucide-react";
import { useRouter } from "@/i18n/navigation";
import { createBooking, type BookingState } from "@/lib/actions/booking";
import { EXTRAS_BY_SERVICE, EXTRA_PRICES, type Extra } from "@/lib/extras";
import { estimate } from "@/lib/pricing";
import { convoyPerDay } from "@/lib/convoy";
import { defaultRange, fromLuandaInput, toLuandaInput } from "@/lib/dates";
import { formatKz } from "@/lib/format";
import { whatsappLink } from "@/lib/whatsapp";
import { DRESS, LANGUAGES, LOCATIONS, MUSIC, SERVICES, type Location, type Preferences, type Service, type TripMode, type Vehicle } from "@/lib/types";
import type { BillingProfile, SavedAddress } from "@/lib/profile";
import { PhoneLogin } from "../PhoneLogin";
import { DELIVERY_KEY } from "./DeliveryPicker";

type Props = {
  fleet: Vehicle[];
  driverFeePerDay: number | null;
  live: boolean;
  customer: { name: string; phone: string } | null;
  billing: BillingProfile[];
  addresses: SavedAddress[];
  preferences: Preferences | null;
  mode: TripMode | null;
  initial: { service: Service; vehicle: string; extras: string[]; convoy: { slug: string; qty: number }[]; note: string; when: string | null };
};

const PAYMENTS = [
  { id: "mcx_express", Icon: Smartphone, badge: "MCX" },
  { id: "mcx_reference", Icon: Landmark, badge: null },
  { id: "card", Icon: CreditCard, badge: null },
] as const;
const AIRPORTS: Location[] = ["airport_aiaan", "airport_4fev"];
const NEIGHBOURHOODS = ["talatona", "kilamba", "ilha", "viana", "benfica"];

function rangeFor(when: string | null): { start: string; end: string } {
  const base = defaultRange();
  const now = new Date();
  if (when === "today") {
    const s = new Date(Math.ceil((now.getTime() + 2 * 3600e3) / 3600e3) * 3600e3);
    return { start: toLuandaInput(s), end: toLuandaInput(new Date(s.getTime() + 24 * 3600e3)) };
  }
  if (when === "weekend") {
    const luanda = new Date(now.getTime() + 3600e3);
    const add = (6 - luanda.getUTCDay() + 7) % 7 || 7;
    const sat = new Date(`${toLuandaInput(new Date(now.getTime() + add * 24 * 3600e3)).slice(0, 10)}T09:00:00+01:00`);
    return { start: toLuandaInput(sat), end: toLuandaInput(new Date(sat.getTime() + 2 * 24 * 3600e3)) };
  }
  return base;
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-6">
      <h2 className="mb-3 text-lg font-black">{title}</h2>
      {children}
    </section>
  );
}

export function Checkout({ fleet, driverFeePerDay, live, customer, billing, addresses, preferences, mode, initial }: Props) {
  const t = useTranslations();
  const locale = useLocale();
  const router = useRouter();
  const [state, action, pending] = useActionState<BookingState, FormData>(createBooking, { status: "idle" });

  const [service, setService] = useState<Service>(initial.service);
  const [vehicleSlug, setVehicleSlug] = useState(initial.vehicle);
  const [convoy, setConvoy] = useState(initial.convoy);
  const [range] = useState(() => rangeFor(initial.when));
  const [start, setStart] = useState(range.start);
  const [end, setEnd] = useState(range.end);
  const [pickup, setPickup] = useState<Location>(initial.service === "transfer" ? "airport_aiaan" : "office");
  const [address, setAddress] = useState("");
  const [extras, setExtras] = useState<string[]>(initial.extras);
  const [payment, setPayment] = useState<(typeof PAYMENTS)[number]["id"]>("mcx_express");
  const [invoice, setInvoice] = useState(false);
  const [company, setCompany] = useState(billing[0]?.company ?? "");
  const [nif, setNif] = useState(billing[0]?.nif ?? "");
  const [prefs, setPrefs] = useState<Preferences>(preferences ?? { ac: 21, water: true, language: locale === "en" ? "en" : "pt" });

  // "Entrega em" chosen on the home screen.
  useEffect(() => {
    if (initial.service === "transfer") return;
    const d = localStorage.getItem(DELIVERY_KEY);
    if (!d || d === "office") return;
    if (d === "airport_aiaan") return setPickup("airport_aiaan");
    setPickup("address");
    setAddress(NEIGHBOURHOODS.includes(d) ? `${t(`app.delivery.places.${d}`)}, Luanda` : d);
  }, [initial.service, t]);

  const vehicle = fleet.find((v) => v.slug === vehicleSlug) ?? null;
  const convoyItems = convoy
    .map((c) => ({ ...c, vehicle: fleet.find((v) => v.slug === c.slug) }))
    .filter((c): c is typeof c & { vehicle: Vehicle } => c.vehicle != null);
  const isConvoy = convoyItems.length > 0;
  const needsLogin = live && !customer;
  const withDriver = service !== "self_drive";
  const vehicleBlocked = service === "self_drive" && vehicle != null && !vehicle.selfDrive;
  const allowedExtras = EXTRAS_BY_SERVICE[service] as readonly string[];
  const chosenExtras = extras.filter((x) => allowedExtras.includes(x));

  const est = useMemo(() => {
    const s = fromLuandaInput(start);
    const e = fromLuandaInput(end);
    if (!s || !e || e <= s) return null;
    return estimate({ vehicle, service, start: s, end: e, driverFeePerDay, extras: chosenExtras });
  }, [start, end, vehicle, service, driverFeePerDay, chosenExtras]);
  const convoyDay = isConvoy ? convoyPerDay(convoyItems, fleet) : null;
  const total = isConvoy ? null : est?.total ?? null;

  const extraPrice = (x: string) => {
    const p = EXTRA_PRICES[x as Extra];
    if (!p || p.kz == null) return t("app.custom.priceToConfirm");
    if (p.kz === 0) return t("app.custom.free");
    return `+${formatKz(p.kz, locale)}`;
  };
  const setPref = <K extends keyof Preferences>(k: K, v: Preferences[K]) => setPrefs((p) => ({ ...p, [k]: v }));

  return (
    <form action={action} className="pb-40">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="source" value="app" />
      <input type="hidden" name="service" value={service} />
      <input type="hidden" name="vehicle" value={isConvoy ? "" : vehicleSlug} />
      <input type="hidden" name="sameReturn" value="on" />
      <input type="hidden" name="paymentMethod" value={payment} />
      {mode && <input type="hidden" name="tripMode" value={mode} />}
      {isConvoy && <input type="hidden" name="convoy" value={JSON.stringify(convoy)} />}
      {withDriver && <input type="hidden" name="preferences" value={JSON.stringify(prefs)} />}
      {chosenExtras.map((x) => <input key={x} type="hidden" name="extras" value={x} />)}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />

      <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-white/10 bg-night/90 px-5 pb-3 pt-[calc(env(safe-area-inset-top)+0.75rem)] backdrop-blur-xl">
        <button type="button" onClick={() => router.back()} aria-label={t("app.back")} className="flex h-10 w-10 items-center justify-center rounded-full text-cyan">
          <ArrowLeft size={22} />
        </button>
        <h1 className="flex-1 text-center text-lg font-black">{t("app.checkout.title")}</h1>
        <Image src="/brand/logo.webp" alt="" width={30} height={36} />
      </header>

      <div className="px-5">
        {/* What */}
        {isConvoy ? (
          <div className="a-card mt-5 p-4">
            <p className="a-label">{t("app.convoy.title")}</p>
            <ul className="space-y-2">
              {convoyItems.map((c) => (
                <li key={c.slug} className="flex items-center gap-3">
                  <Image src={c.vehicle.image} alt="" width={120} height={72} unoptimized className="h-10 w-16 object-contain" />
                  <span className="flex-1 text-sm font-bold">{c.vehicle.name}</span>
                  <button type="button" aria-label="-" onClick={() => setConvoy((cs) => cs.map((x) => (x.slug === c.slug ? { ...x, qty: Math.max(0, x.qty - 1) } : x)).filter((x) => x.qty > 0))} className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10"><Minus size={14} /></button>
                  <span className="w-5 text-center font-bold">{c.qty}</span>
                  <button type="button" aria-label="+" onClick={() => setConvoy((cs) => cs.map((x) => (x.slug === c.slug ? { ...x, qty: Math.min(10, x.qty + 1) } : x)))} className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10"><Plus size={14} /></button>
                </li>
              ))}
            </ul>
          </div>
        ) : vehicle ? (
          <div className="a-card mt-5 flex items-center gap-4 p-4">
            <div className="flex h-20 w-28 shrink-0 items-center rounded-2xl bg-gradient-to-br from-navy to-night">
              <Image src={vehicle.image} alt={vehicle.name} width={200} height={120} unoptimized className="w-full object-contain" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate font-black">{vehicle.name}</p>
              <p className="text-sm text-cyan">
                {est ? t("booking.days", { count: est.days }) : "—"} · {withDriver ? t("app.checkout.withDriver") : t("app.checkout.selfDrive")}
              </p>
              <p className="mt-1 flex gap-3 text-xs text-white/55">
                <span className="flex items-center gap-1"><Users size={12} />{vehicle.seats}</span>
                <span className="flex items-center gap-1"><Cog size={12} />{t(`common.${vehicle.transmission}`)}</span>
                <span className="flex items-center gap-1"><Briefcase size={12} />{vehicle.bags}</span>
              </p>
              <button type="button" onClick={() => setVehicleSlug("")} className="mt-1 text-xs font-semibold text-cyan">{t("app.checkout.change")}</button>
            </div>
          </div>
        ) : (
          <label className="mt-5 block">
            <span className="a-label">{t("booking.stepVehicle")}</span>
            <select className="a-field" value={vehicleSlug} onChange={(e) => setVehicleSlug(e.target.value)}>
              <option value="">{t("booking.anyVehicle")}</option>
              {fleet.map((v) => (
                <option key={v.slug} value={v.slug} disabled={service === "self_drive" && !v.selfDrive}>
                  {v.name} · {v.pricePerDay != null ? formatKz(v.pricePerDay, locale) : t("common.onRequest")}
                </option>
              ))}
            </select>
          </label>
        )}

        {/* Service */}
        <div className="no-scrollbar -mx-5 mt-4 flex gap-2 overflow-x-auto px-5" role="radiogroup" aria-label={t("booking.stepService")}>
          {SERVICES.map((s) => (
            <button
              key={s}
              type="button"
              role="radio"
              aria-checked={s === service}
              onClick={() => {
                setService(s);
                if (s === "transfer" && !AIRPORTS.includes(pickup)) setPickup("airport_aiaan");
              }}
              className={`a-chip ${s === service ? "a-chip-on" : ""}`}
            >
              {t(`services.${s}`)}
            </button>
          ))}
        </div>
        {vehicleBlocked && <p className="mt-2 text-sm text-red-300">{t("booking.vehicleNotSelfDrive")}</p>}

        {/* When and where */}
        <Section title={t("app.checkout.datesTitle")}>
          <div className="a-card space-y-4 p-4">
            <div className="grid grid-cols-2 gap-3">
              <label>
                <span className="a-label flex items-center gap-1"><CalendarDays size={12} />{t("booking.start")}</span>
                <input type="datetime-local" name="start" className="a-field px-3" value={start} onChange={(e) => setStart(e.target.value)} required />
              </label>
              <label>
                <span className="a-label flex items-center gap-1"><CalendarDays size={12} />{t("booking.end")}</span>
                <input type="datetime-local" name="end" className="a-field px-3" value={end} min={start} onChange={(e) => setEnd(e.target.value)} required />
              </label>
            </div>
            <label className="block">
              <span className="a-label flex items-center gap-1"><MapPin size={12} />{t("booking.pickup")}</span>
              <select name="pickupLocation" className="a-field" value={pickup} onChange={(e) => setPickup(e.target.value as Location)}>
                {LOCATIONS.map((l) => (
                  <option key={l} value={l}>{t(`locations.${l}`)}</option>
                ))}
              </select>
            </label>
            {pickup === "address" && (
              <>
                {addresses.length > 0 && (
                  <div className="no-scrollbar flex gap-2 overflow-x-auto">
                    {addresses.map((a, i) => (
                      <button key={i} type="button" onClick={() => setAddress(a.address)} className="a-chip py-1.5 text-xs">
                        {t(`app.profile.addressLabels.${a.label}`)}
                      </button>
                    ))}
                  </div>
                )}
                <input name="pickupAddress" className="a-field" value={address} onChange={(e) => setAddress(e.target.value)} placeholder={t("booking.addressPlaceholder")} required maxLength={300} />
              </>
            )}
            {AIRPORTS.includes(pickup) && (
              <label className="block">
                <span className="a-label">{t("booking.flight")}</span>
                <input name="flightNumber" className="a-field uppercase" placeholder="DT 652" maxLength={12} />
                <span className="mt-1 block text-xs text-white/50">{t("booking.flightHint")}</span>
              </label>
            )}
            <p className="inline-flex rounded-lg bg-emerald-400/15 px-2.5 py-1 text-xs font-bold text-emerald-300">{t("common.freeDelivery")}</p>
          </div>
        </Section>

        {/* Extras */}
        {allowedExtras.length > 0 && (
          <Section title={t("booking.extras")}>
            <div className="flex flex-wrap gap-2">
              {allowedExtras.map((x) => {
                const on = extras.includes(x);
                return (
                  <button
                    key={x}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setExtras((p) => (on ? p.filter((e) => e !== x) : [...p, x]))}
                    className={`a-chip ${on ? "a-chip-on" : ""}`}
                  >
                    {t(`app.extras.${x}.title`)} <span className="text-[11px] opacity-70">{extraPrice(x)}</span>
                  </button>
                );
              })}
            </div>
          </Section>
        )}

        {/* Chauffeur preferences */}
        {withDriver && (
          <Section title={t("app.prefs.title")}>
            <div className="a-card space-y-4 p-4 text-sm">
              <div className="flex items-center justify-between">
                <span>{t("app.prefs.ac")}</span>
                <span className="flex items-center gap-3">
                  <button type="button" aria-label="-" onClick={() => setPref("ac", Math.max(16, (prefs.ac ?? 21) - 1))} className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10"><Minus size={14} /></button>
                  <span className="w-10 text-center font-bold">{prefs.ac ?? 21}°C</span>
                  <button type="button" aria-label="+" onClick={() => setPref("ac", Math.min(28, (prefs.ac ?? 21) + 1))} className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10"><Plus size={14} /></button>
                </span>
              </div>
              <div>
                <span className="a-label">{t("app.prefs.music")}</span>
                <div className="flex flex-wrap gap-2">
                  {MUSIC.map((m) => (
                    <button key={m} type="button" onClick={() => setPref("music", m)} aria-pressed={prefs.music === m} className={`a-chip py-1.5 text-xs ${prefs.music === m ? "a-chip-on" : ""}`}>{t(`app.prefs.musicOptions.${m}`)}</button>
                  ))}
                </div>
              </div>
              <div>
                <span className="a-label">{t("app.prefs.language")}</span>
                <div className="flex gap-2">
                  {LANGUAGES.map((l) => (
                    <button key={l} type="button" onClick={() => setPref("language", l)} aria-pressed={prefs.language === l} className={`a-chip py-1.5 text-xs uppercase ${prefs.language === l ? "a-chip-on" : ""}`}>{l}</button>
                  ))}
                </div>
              </div>
              <div>
                <span className="a-label">{t("app.prefs.dress")}</span>
                <div className="flex gap-2">
                  {DRESS.map((d) => (
                    <button key={d} type="button" onClick={() => setPref("dress", d)} aria-pressed={prefs.dress === d} className={`a-chip py-1.5 text-xs ${prefs.dress === d ? "a-chip-on" : ""}`}>{t(`app.prefs.dressOptions.${d}`)}</button>
                  ))}
                </div>
              </div>
              <label className="flex items-center justify-between">
                <span>{t("app.prefs.water")}</span>
                <input type="checkbox" checked={prefs.water ?? false} onChange={(e) => setPref("water", e.target.checked)} className="h-5 w-5 accent-cyan" />
              </label>
            </div>
          </Section>
        )}

        {/* Payment */}
        <Section title={t("app.checkout.payment")}>
          <div className="space-y-3" role="radiogroup" aria-label={t("app.checkout.payment")}>
            {PAYMENTS.map(({ id, Icon, badge }) => {
              const on = payment === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => setPayment(id)}
                  className={`flex w-full items-center gap-4 rounded-3xl border p-4 text-left transition ${on ? "border-cyan bg-gradient-to-r from-brand/25 to-transparent" : "border-white/10 bg-white/[0.045]"}`}
                >
                  <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 ${on ? "border-cyan" : "border-white/30"}`}>
                    {on && <span className="h-3 w-3 rounded-full bg-cyan" />}
                  </span>
                  <span className="flex-1">
                    <span className="block font-bold">{t(`app.pay.${id}.title`)}</span>
                    <span className="block text-sm text-white/55">{t(`app.pay.${id}.text`)}</span>
                  </span>
                  {badge ? <span className="rounded-lg bg-cyan px-2 py-1 text-xs font-black text-night">{badge}</span> : <Icon size={22} className="text-white/40" />}
                </button>
              );
            })}
          </div>
          <p className="mt-2 text-xs text-white/50">{t("app.checkout.paymentNote")}</p>

          <div className="a-card mt-3 p-4">
            <label className="flex items-center justify-between gap-4">
              <span>
                <span className="block font-bold">{t("app.checkout.invoice")}</span>
                <span className="block text-sm text-white/55">{t("app.checkout.invoiceText")}</span>
              </span>
              <span className={`relative h-8 w-14 shrink-0 rounded-full transition ${invoice ? "bg-gradient-to-r from-brand to-cyan" : "bg-white/15"}`}>
                <input type="checkbox" className="absolute inset-0 opacity-0" checked={invoice} onChange={(e) => setInvoice(e.target.checked)} />
                <span className={`pointer-events-none absolute top-1 h-6 w-6 rounded-full bg-white transition-all ${invoice ? "left-7" : "left-1"}`} />
              </span>
            </label>
            {invoice && (
              <div className="mt-4 space-y-3">
                {billing.length > 1 && (
                  <div className="flex flex-wrap gap-2">
                    {billing.map((b, i) => (
                      <button key={i} type="button" onClick={() => { setCompany(b.company); setNif(b.nif); }} className="a-chip py-1.5 text-xs">{b.company}</button>
                    ))}
                  </div>
                )}
                <input name="company" className="a-field" placeholder={t("booking.company")} value={company} onChange={(e) => setCompany(e.target.value)} maxLength={160} required />
                <input name="nif" className="a-field" placeholder={t("booking.nif")} value={nif} onChange={(e) => setNif(e.target.value)} maxLength={20} required />
              </div>
            )}
          </div>
        </Section>

        {/* Who */}
        <Section title={t("booking.stepYou")}>
          {needsLogin ? (
            <div className="rounded-3xl bg-white p-5 text-ink">
              <p className="font-bold text-navy">{t("booking.verifyTitle")}</p>
              <p className="mb-2 text-sm text-slate-600">{t("booking.verifyText")}</p>
              <PhoneLogin compact />
            </div>
          ) : (
            <div className="space-y-3">
              <input name="name" className="a-field" autoComplete="name" placeholder={t("booking.name")} defaultValue={customer?.name ?? ""} required minLength={2} maxLength={120} />
              {customer ? (
                <p className="flex items-center gap-2 text-sm font-medium text-emerald-300">
                  <ShieldCheck size={18} /> {t("booking.verifiedAs", { phone: customer.phone })}
                  <input type="hidden" name="phone" value={customer.phone} />
                </p>
              ) : (
                <input name="phone" type="tel" className="a-field" autoComplete="tel" placeholder={t("booking.phone")} required maxLength={30} />
              )}
              <input name="email" type="email" className="a-field" autoComplete="email" placeholder={t("booking.email")} maxLength={200} />
            </div>
          )}
          <textarea name="notes" rows={3} className="a-field mt-3" placeholder={t("booking.notesPlaceholder")} defaultValue={initial.note} maxLength={2000} />
        </Section>

        {/* Price */}
        <div className="a-card mt-6 p-4 text-sm">
          {isConvoy ? (
            <>
              <div className="flex justify-between"><span className="text-white/70">{t("app.convoy.indicative")}</span><span>{convoyDay != null ? `${formatKz(convoyDay, locale)}/${t("common.perDay")}` : t("common.onRequest")}</span></div>
              <p className="mt-2 text-xs text-white/50">{t("app.convoy.quoteNote")}</p>
            </>
          ) : (
            <dl className="space-y-2">
              <div className="flex justify-between">
                <dt className="text-white/70">{t("app.checkout.rental", { count: est?.days ?? 0 })}</dt>
                <dd>{est?.vehicleTotal != null ? formatKz(est.vehicleTotal + est.discount, locale) : t("common.toConfirm")}</dd>
              </div>
              {est != null && est.discount > 0 && (
                <div className="flex justify-between text-cyan"><dt>{t("app.checkout.discount")}</dt><dd>-{formatKz(est.discount, locale)}</dd></div>
              )}
              {withDriver && (
                <div className="flex justify-between"><dt className="text-white/70">{t("booking.driverLine")}</dt><dd>{est?.driverTotal != null ? formatKz(est.driverTotal, locale) : t("common.toConfirm")}</dd></div>
              )}
              {chosenExtras.length > 0 && (
                <div className="flex justify-between"><dt className="text-white/70">{t("booking.extras")}</dt><dd>{est?.extrasToConfirm ? t("common.toConfirm") : formatKz(est?.extrasTotal ?? 0, locale)}</dd></div>
              )}
              <div className="flex justify-between"><dt className="text-white/70">{t("app.checkout.delivery")}</dt><dd className="text-emerald-300">{t("app.custom.free")}</dd></div>
              <div className="flex justify-between border-t border-white/10 pt-3 text-base">
                <dt className="font-black">{t("app.checkout.total")}</dt>
                <dd className="font-black text-cyan">{total != null ? formatKz(total, locale) : t("common.toConfirm")}</dd>
              </div>
              <p className="text-xs text-white/45">{est?.needsQuote ? t("booking.quoteNote") : est?.extrasToConfirm ? t("app.custom.plusToConfirm") : t("booking.estimateNote")}</p>
            </dl>
          )}
        </div>

        <label className="mt-5 flex items-start gap-3 text-sm text-white/70">
          <input type="checkbox" name="consent" required className="mt-0.5 h-5 w-5 accent-cyan" />
          {t("booking.consent")}
        </label>

        {state.status === "error" && (
          <p role="alert" className="mt-4 rounded-2xl bg-red-500/15 p-3 text-sm text-red-200">{t(`booking.errors.${state.error}`)}</p>
        )}
      </div>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-night/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl">
        <div className="mx-auto max-w-lg px-5 py-3">
          {state.status === "demo" ? (
            <a href={whatsappLink(state.whatsappText)} target="_blank" rel="noreferrer" className="btn-whatsapp w-full py-4">{t("booking.sendWhatsapp")}</a>
          ) : (
            <button type="submit" disabled={pending || vehicleBlocked || needsLogin} className="a-btn w-full py-4 text-base">
              {pending ? t("booking.submitting") : t("app.checkout.confirm", { method: t(`app.pay.${payment}.short`) })}
            </button>
          )}
          <p className="mt-2 flex items-center justify-center gap-1.5 text-xs text-white/50"><Lock size={12} />{t("common.freeCancellation")}</p>
        </div>
      </div>
    </form>
  );
}
