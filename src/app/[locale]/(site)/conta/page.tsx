import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getCustomer } from "@/lib/auth";
import { signOutCustomer } from "@/lib/actions/account";
import { supabaseConfigured } from "@/lib/supabase/config";
import { userClient } from "@/lib/supabase/server";
import { formatDateTime, formatKz } from "@/lib/format";
import type { Booking } from "@/lib/types";
import { Link } from "@/i18n/navigation";
import { PhoneLogin } from "@/components/PhoneLogin";
import { NotificationToggle } from "@/components/NotificationToggle";
import { StatusBadge } from "@/components/StatusBadge";

export async function generateMetadata({ params }: PageProps<"/[locale]/conta">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "account" });
  return { title: t("title"), robots: { index: false } };
}

export default async function AccountPage({ params }: PageProps<"/[locale]/conta">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();

  if (!supabaseConfigured()) {
    return (
      <section className="container-x max-w-2xl py-12">
        <h1 className="text-3xl font-black text-navy">{t("account.title")}</h1>
        <p className="mt-4 text-slate-600">{t("auth.errors.notConfigured")}</p>
      </section>
    );
  }

  const me = await getCustomer();
  if (!me) {
    return (
      <section className="container-x py-12">
        <PhoneLogin />
      </section>
    );
  }

  const db = await userClient();
  const { data } = await db
    .from("bookings")
    .select("*")
    .eq("user_id", me.id)
    .order("start_at", { ascending: false })
    .limit(50);
  const bookings = (data ?? []) as Booking[];

  return (
    <section className="container-x max-w-3xl py-12">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-navy">{t("account.hello", { name: me.fullName ?? "" })}</h1>
          {me.phone && <p className="mt-1 text-slate-600">{me.phone}</p>}
        </div>
        <form action={signOutCustomer}>
          <button className="btn-outline py-2">{t("account.logout")}</button>
        </form>
      </div>

      <div className="mt-6">
        <NotificationToggle hint="customer" showTest />
      </div>

      <div className="mt-10 flex items-center justify-between gap-4">
        <h2 className="text-xl font-bold text-navy">{t("account.bookings")}</h2>
        <Link href="/reservar" className="btn-primary py-2">{t("common.bookNow")}</Link>
      </div>
      {bookings.length === 0 ? (
        <p className="py-10 text-center text-slate-500">{t("account.empty")}</p>
      ) : (
        <ul className="mt-4 space-y-3">
          {bookings.map((b) => (
            <li key={b.id} className="card p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono font-black text-navy">{b.reference}</span>
                <StatusBadge status={b.status} />
              </div>
              <p className="mt-2 text-sm text-slate-700">
                {t(`services.${b.service}`)} · {b.vehicle_name ?? t("booking.anyVehicle")}
              </p>
              <p className="text-sm text-slate-600">
                {formatDateTime(b.start_at, locale)} → {formatDateTime(b.end_at, locale)}
              </p>
              <p className="mt-1 text-sm font-semibold text-navy">
                {b.estimated_total_kz != null ? formatKz(b.estimated_total_kz, locale) : t("common.toConfirm")}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
