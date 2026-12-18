import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { supabaseConfigured } from "@/lib/supabase/config";
import { userClient } from "@/lib/supabase/server";
import { formatDateTime, formatKz } from "@/lib/format";
import { whatsappTo } from "@/lib/whatsapp";
import { BOOKING_STATUSES, type Booking, type BookingStatus } from "@/lib/types";
import { AdminLogin } from "@/components/AdminLogin";
import { NotificationToggle } from "@/components/NotificationToggle";
import { VapidGenerator } from "@/components/VapidGenerator";
import { pushConfigured } from "@/lib/push";
import { StatusBadge } from "@/components/StatusBadge";
import { signOut, updateBookingStatus, updateStaffNotes } from "./actions";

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
    return (
      <Shell title={t("admin.title")}>
        <p className="text-slate-600">{t("admin.notStaff")}</p>
        <form action={signOut}><button className="btn-outline mt-4">{t("admin.logout")}</button></form>
      </Shell>
    );
  }

  const filter = BOOKING_STATUSES.includes(sp.status as BookingStatus) ? (sp.status as BookingStatus) : null;
  let query = db.from("bookings").select("*").order("start_at", { ascending: true }).limit(200);
  query = filter ? query.eq("status", filter) : query.not("status", "in", "(completed,cancelled)");
  const { data: bookings, error } = await query;
  if (error) console.error("admin bookings:", error.message);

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
              {b.notes && <p className="mt-3 rounded-lg bg-mist p-3 text-sm text-slate-700">{b.notes}</p>}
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
