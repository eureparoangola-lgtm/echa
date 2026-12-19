import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { supabaseConfigured } from "@/lib/supabase/config";
import { userClient } from "@/lib/supabase/server";
import { formatDateTime, formatKz } from "@/lib/format";
import { whatsappTo } from "@/lib/whatsapp";
import { BOOKING_STATUSES, type Booking, type BookingStatus } from "@/lib/types";
import { AdminLogin } from "@/components/AdminLogin";
import { CopyText } from "@/components/CopyText";
import { NotificationToggle } from "@/components/NotificationToggle";
import { VapidGenerator } from "@/components/VapidGenerator";
import { pushConfigured } from "@/lib/push";
import { StatusBadge } from "@/components/StatusBadge";
import { markSosHandled, reviewDocument, saveDriver, signOut, updateBookingStatus, updateStaffNotes } from "./actions";
import { signedUrls } from "@/lib/files";
import { serviceRoleConfigured } from "@/lib/supabase/config";

export const metadata: Metadata = { title: "Back office", robots: { index: false, follow: false } };

export default async function AdminPage({ params, searchParams }: PageProps<"/[locale]/admin">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  const sp = await searchParams;

  if (!supabaseConfigured()) {
    return <Shell title={t("admin.title")}><p className="text-slate-600">{t("admin.notConfigured")}</p></Shell>;
  }

  const db = await userClient();
  const { data: auth } = await db.auth.getUser();
  if (!auth.user) {
    return <Shell title={t("admin.title")}><AdminLogin /></Shell>;
  }

  const { data: staff } = await db.from("staff").select("full_name, role").eq("user_id", auth.user.id).maybeSingle();
  if (!staff) {
    const { data: me } = await db.from("profiles").select("full_name").eq("id", auth.user.id).maybeSingle();
    return (
      <Shell title={t("admin.title")}>
        <div className="card max-w-2xl space-y-3 p-6">
          <p className="font-semibold text-navy">{t("admin.notStaff")}</p>
          <p className="text-sm text-slate-600">
            {t("admin.signedInAs", { who: auth.user.phone ? `+${auth.user.phone}` : (auth.user.email ?? auth.user.id) })}
          </p>
          <p className="text-sm text-slate-600">{t("admin.grantHow")}</p>
          <CopyText text={grantSql(auth.user.id, me?.full_name)} />
        </div>
        <form action={signOut}><button className="btn-outline mt-4">{t("admin.logout")}</button></form>
      </Shell>
    );
  }

  const filter = BOOKING_STATUSES.includes(sp.status as BookingStatus) ? (sp.status as BookingStatus) : null;
  let query = db.from("bookings").select("*").order("start_at", { ascending: true }).limit(200);
  query = filter ? query.eq("status", filter) : query.not("status", "in", "(completed,cancelled)");
  const { data: bookings, error } = await query;
  if (error) console.error("admin bookings:", error.message);

  // Live trips, SOS alerts, inspection photos and documents to check.
  const ids = (bookings ?? []).map((b) => b.id as string);
  const [linksRes, photosRes, sosRes, docsRes] = await Promise.all([
    ids.length ? db.from("driver_links").select("booking_id, token").in("booking_id", ids) : Promise.resolve({ data: [] }),
    ids.length ? db.from("inspections").select("booking_id, stage, shot, path, taken_by, created_at").in("booking_id", ids).order("created_at") : Promise.resolve({ data: [] }),
    db.from("sos_events").select("*").is("handled_at", null).order("created_at", { ascending: false }).limit(20),
    db.from("customer_documents").select("id, user_id, kind, path, created_at").eq("status", "pending").order("created_at").limit(30),
  ]);
  const links = new Map((linksRes.data ?? []).map((l) => [l.booking_id as string, l.token as string]));
  const photoRows = (photosRes.data ?? []) as { booking_id: string; stage: string; shot: string; path: string; taken_by: string; created_at: string }[];
  const docRows = (docsRes.data ?? []) as { id: number; user_id: string; kind: string; path: string; created_at: string }[];
  const urls = serviceRoleConfigured() ? await signedUrls([...photoRows.map((r) => r.path), ...docRows.map((d) => d.path)]) : [];
  const photoUrl = (i: number) => urls[i] ?? null;
  const docUrl = (i: number) => urls[photoRows.length + i] ?? null;
  const { data: docPeople } = docRows.length
    ? await db.from("profiles").select("id, full_name, phone").in("id", docRows.map((d) => d.user_id))
    : { data: [] };
  const site = process.env.NEXT_PUBLIC_SITE_URL || "";
  const sos = sosRes.data ?? [];

  return (
    <Shell
      title={t("admin.bookings")}
      aside={
        <form action={signOut} className="flex items-center gap-3 text-sm text-slate-600">
          <span>{staff.full_name}</span>
          <button className="btn-outline py-1.5">{t("admin.logout")}</button>
        </form>
      }
    >
      {!pushConfigured() && staff.role === "admin" && <VapidGenerator />}
      <div className="mb-6">
        <NotificationToggle hint="staff" showTest />
      </div>

      {sos.length > 0 && (
        <section id="sos" className="mb-6 rounded-2xl border-2 border-red-300 bg-red-50 p-4">
          <h2 className="font-black text-red-700">SOS 24/24 ({sos.length})</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {sos.map((e) => (
              <li key={e.id} className="flex flex-wrap items-center gap-3 rounded-xl bg-white p-3">
                <span className="font-bold text-red-700">{t(`app.sos.kinds.${e.kind}`)}</span>
                <span className="text-slate-600">{formatDateTime(e.created_at, locale)}</span>
                {e.phone && <a className="text-brand" href={`tel:${e.phone}`}>{e.phone}</a>}
                {e.lat != null && (
                  <a className="text-brand underline" target="_blank" rel="noreferrer" href={`https://maps.google.com/?q=${e.lat},${e.lng}`}>{t("admin.openMap")}</a>
                )}
                <form action={markSosHandled} className="ml-auto">
                  <input type="hidden" name="id" value={e.id} />
                  <button className="btn-outline py-1 text-xs">{t("admin.handled")}</button>
                </form>
              </li>
            ))}
          </ul>
        </section>
      )}

      {docRows.length > 0 && (
        <section className="card mb-6 p-4">
          <h2 className="font-black text-navy">{t("admin.documents")} ({docRows.length})</h2>
          <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {docRows.map((d, i) => {
              const who = docPeople?.find((p) => p.id === d.user_id);
              const url = docUrl(i);
              return (
                <li key={d.id} className="rounded-xl border border-slate-200 p-3 text-sm">
                  <p className="font-bold">{who?.full_name ?? who?.phone ?? d.user_id.slice(0, 8)}</p>
                  <p className="text-slate-500">{t(`app.profile.docs.${d.kind}`)} · {formatDateTime(d.created_at, locale)}</p>
                  {url && (
                    <a href={url} target="_blank" rel="noreferrer">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={url} alt="" className="mt-2 h-32 w-full rounded-lg object-cover" />
                    </a>
                  )}
                  <div className="mt-2 flex gap-2">
                    {(["verified", "rejected"] as const).map((st) => (
                      <form key={st} action={reviewDocument}>
                        <input type="hidden" name="id" value={d.id} />
                        <input type="hidden" name="status" value={st} />
                        <button className={st === "verified" ? "btn-primary py-1.5 text-xs" : "btn-outline py-1.5 text-xs"}>{t(`admin.doc.${st}`)}</button>
                      </form>
                    ))}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}
      <div className="flex flex-wrap gap-2">
        <Link href="/admin" className={`chip ${!filter ? "border-navy bg-navy text-white" : "border-slate-300"}`}>{t("admin.filterAll")}</Link>
        {BOOKING_STATUSES.map((s) => (
          <Link key={s} href={{ pathname: "/admin", query: { status: s } }} className={`chip ${filter === s ? "border-navy bg-navy text-white" : "border-slate-300"}`}>
            {t(`statuses.${s}`)}
          </Link>
        ))}
      </div>

      {!bookings?.length ? (
        <p className="py-16 text-center text-slate-500">{t("admin.empty")}</p>
      ) : (
        <ul className="mt-6 space-y-4">
          {(bookings as Booking[]).map((b) => (
            <li key={b.id} className="card p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="font-mono text-lg font-black text-navy">{b.reference}</span>
                  <StatusBadge status={b.status} />
                  <span className="text-sm text-slate-500">{t(`services.${b.service}`)}</span>
                </div>
                <form action={updateBookingStatus} className="flex items-center gap-2">
                  <input type="hidden" name="id" value={b.id} />
                  <label className="sr-only" htmlFor={`s-${b.id}`}>{t("admin.setStatus")}</label>
                  <select id={`s-${b.id}`} name="status" defaultValue={b.status} className="field py-1.5">
                    {BOOKING_STATUSES.map((s) => <option key={s} value={s}>{t(`statuses.${s}`)}</option>)}
                  </select>
                  <button className="btn-primary py-1.5">{t("admin.saveNotes")}</button>
                </form>
              </div>
              <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <dt className="text-slate-500">{t("admin.customer")}</dt>
                  <dd className="font-medium">{b.customer_name}</dd>
                  <dd><a className="text-brand" href={`tel:${b.customer_phone}`}>{b.customer_phone}</a></dd>
                  {b.customer_email && <dd className="break-all">{b.customer_email}</dd>}
                  {b.company_name && <dd>{b.company_name}{b.company_nif ? ` · NIF ${b.company_nif}` : ""}</dd>}
                </div>
                <div>
                  <dt className="text-slate-500">{t("admin.dates")}</dt>
                  <dd>{formatDateTime(b.start_at, locale)}</dd>
                  <dd>{formatDateTime(b.end_at, locale)}</dd>
                  <dd className="text-slate-500">{t("booking.days", { count: b.days })}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">{t("manage.vehicle")}</dt>
                  <dd className="font-medium">{b.vehicle_name ?? t("booking.anyVehicle")}</dd>
                  <dd>{t(`locations.${b.pickup_location}`)}{b.pickup_address ? ` — ${b.pickup_address}` : ""}</dd>
                  {b.flight_number && <dd>✈ {b.flight_number}</dd>}
                  {b.extras.length > 0 && <dd className="text-slate-600">{b.extras.map((e) => t(`extras.${e}`)).join(", ")}</dd>}
                </div>
                <div>
                  <dt className="text-slate-500">{t("admin.estimate")}</dt>
                  <dd className="font-bold">{b.estimated_total_kz != null ? formatKz(b.estimated_total_kz, locale) : t("common.toConfirm")}</dd>
                  <dd className="mt-2">
                    <a
                      className="btn-whatsapp px-3 py-1.5 text-xs"
                      target="_blank"
                      rel="noreferrer"
                      href={whatsappTo(b.customer_phone, `E.CHABANGO — ${b.reference}`)}
                    >
                      {t("admin.openWhatsapp")}
                    </a>
                  </dd>
                </div>
              </dl>
              {(b.payment_method || b.convoy?.length || b.preferences || b.trip_mode) && (
                <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-700">
                  {b.payment_method && <span>💳 {t(`app.pay.${b.payment_method}.title`)}</span>}
                  {b.trip_mode && <span>{t(`app.modes.${b.trip_mode}.title`)}</span>}
                  {b.convoy?.length ? <span>🚘 {b.convoy.map((c) => `${c.qty}× ${c.name}`).join(", ")}</span> : null}
                  {b.preferences && (
                    <span>
                      {[
                        b.preferences.ac != null && `${b.preferences.ac}°C`,
                        b.preferences.music && t(`app.prefs.musicOptions.${b.preferences.music}`),
                        b.preferences.water && t("app.prefs.water"),
                        b.preferences.language && b.preferences.language.toUpperCase(),
                        b.preferences.dress && t(`app.prefs.dressOptions.${b.preferences.dress}`),
                      ].filter(Boolean).join(" · ")}
                    </span>
                  )}
                </p>
              )}
              {b.notes && <p className="mt-3 rounded-lg bg-mist p-3 text-sm text-slate-700">{b.notes}</p>}

              <form action={saveDriver} className="mt-3 grid gap-2 rounded-xl border border-slate-200 p-3 sm:grid-cols-[1fr_1fr_8rem_auto]">
                <input type="hidden" name="id" value={b.id} />
                <input name="driver_name" defaultValue={b.driver_name ?? ""} placeholder={t("admin.driverName")} className="field" maxLength={80} />
                <input name="driver_phone" defaultValue={b.driver_phone ?? ""} placeholder={t("admin.driverPhone")} className="field" maxLength={30} />
                <input name="vehicle_plate" defaultValue={b.vehicle_plate ?? ""} placeholder={t("admin.plate")} className="field uppercase" maxLength={20} />
                <button className="btn-outline py-2">{t("admin.saveDriver")}</button>
                {links.get(b.id) && (
                  <p className="flex flex-wrap items-center gap-2 text-xs text-slate-600 sm:col-span-4">
                    <span>{t("admin.driverLink")}:</span>
                    <a className="break-all text-brand" href={`/motorista/${links.get(b.id)}`} target="_blank" rel="noreferrer">{`${site}/motorista/${links.get(b.id)}`}</a>
                    {b.driver_phone && (
                      <a
                        className="btn-whatsapp px-3 py-1 text-xs"
                        target="_blank"
                        rel="noreferrer"
                        href={whatsappTo(b.driver_phone, `E.CHABANGO ${b.reference}\n${site}/motorista/${links.get(b.id)}`)}
                      >
                        {t("admin.sendToDriver")}
                      </a>
                    )}
                    {b.trip_stage && <span className="rounded bg-cyan/10 px-2 py-0.5 font-semibold text-brand">{t(`app.trip.stage.${b.trip_stage}`)}</span>}
                    {b.handover_code && <span>{t("app.key.title")}: <b className="font-mono">{b.handover_code}</b></span>}
                  </p>
                )}
              </form>

              {photoRows.some((r) => r.booking_id === b.id) && (
                <div className="mt-3">
                  <p className="text-xs font-semibold text-slate-500">{t("app.inspection.title")}</p>
                  <div className="mt-1 flex gap-2 overflow-x-auto">
                    {photoRows.map((r, i) =>
                      r.booking_id === b.id && photoUrl(i) ? (
                        <a key={i} href={photoUrl(i)!} target="_blank" rel="noreferrer" className="shrink-0 text-center text-[10px] text-slate-500">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={photoUrl(i)!} alt="" className="h-16 w-20 rounded-lg object-cover" />
                          {t(`app.inspection.stage.${r.stage}`)} · {t(`app.inspection.shots.${r.shot}`)} · {t(`admin.by.${r.taken_by}`)}
                          <br />
                          {formatDateTime(r.created_at, locale)}
                        </a>
                      ) : null,
                    )}
                  </div>
                </div>
              )}
              <form action={updateStaffNotes} className="mt-3 flex gap-2">
                <input type="hidden" name="id" value={b.id} />
                <input name="staff_notes" defaultValue={b.staff_notes ?? ""} placeholder={t("admin.staffNotes")} className="field" />
                <button className="btn-outline py-2">{t("admin.saveNotes")}</button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </Shell>
  );
}

/** The SQL that makes this account an admin; only someone with access to the Supabase project can run it. */
function grantSql(userId: string, name: unknown) {
  const fullName = (typeof name === "string" && name.trim() ? name.trim() : "Admin").slice(0, 80).replace(/'/g, "''");
  return `insert into public.staff (user_id, full_name, role)\nvalues ('${userId}', '${fullName}', 'admin')\non conflict (user_id) do nothing;`;
}

function Shell({ title, aside, children }: { title: string; aside?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="container-x py-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-black text-navy">{title}</h1>
        {aside}
      </div>
      {children}
    </section>
  );
}
