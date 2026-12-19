import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Crown, Globe, MessageCircle, Phone, LogOut, ShieldCheck, ChevronRight } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { getCustomer } from "@/lib/auth";
import { getFleet } from "@/lib/fleet";
import { getProfile } from "@/lib/profile";
import { getTripMode } from "@/lib/mode";
import { signOutCustomer } from "@/lib/actions/account";
import { BUSINESS } from "@/lib/business";
import { formatKz } from "@/lib/format";
import { clubTier, CLUB_TIERS } from "@/lib/club";
import { supabaseConfigured } from "@/lib/supabase/config";
import { userClient } from "@/lib/supabase/server";
import { whatsappLink } from "@/lib/whatsapp";
import { PhoneLogin } from "@/components/PhoneLogin";
import { NotificationToggle } from "@/components/NotificationToggle";
import { AddressesForm, BillingForm, DocumentUpload, ModePicker, PreferencesForm } from "@/components/app/ProfileForms";

function Card({ id, title, children }: { id?: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="mt-6 scroll-mt-6">
      <h2 className="mb-3 text-lg font-black">{title}</h2>
      <div className="a-card p-4">{children}</div>
    </section>
  );
}

export default async function ProfilePage({ params }: PageProps<"/[locale]/app/perfil">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  const me = supabaseConfigured() ? await getCustomer() : null;
  const other = locale === "pt" ? "en" : "pt";

  const help = (
    <Card title={t("app.profile.help")}>
      <div className="grid grid-cols-3 gap-2 text-xs font-bold">
        <a href={whatsappLink("Olá E.CHABANGO!")} target="_blank" rel="noreferrer" className="flex flex-col items-center gap-1 rounded-2xl bg-[#25d366]/15 p-3 text-[#25d366]"><MessageCircle size={20} />WhatsApp</a>
        <a href={`tel:${BUSINESS.phone.replace(/\s/g, "")}`} className="flex flex-col items-center gap-1 rounded-2xl bg-white/5 p-3"><Phone size={20} className="text-cyan" />{t("common.call")}</a>
        <Link href="/app/perfil" locale={other} className="flex flex-col items-center gap-1 rounded-2xl bg-white/5 p-3"><Globe size={20} className="text-cyan" />{t("nav.switchTo")}</Link>
      </div>
      <p className="mt-3 text-center text-xs text-white/45">{BUSINESS.address} · {BUSINESS.phone}</p>
    </Card>
  );

  if (!me) {
    return (
      <div className="px-5 pt-[calc(env(safe-area-inset-top)+1.25rem)]">
        <h1 className="text-3xl font-black">{t("tabs.profile")}</h1>
        <p className="mt-1 text-white/60">{t("app.profile.signedOut")}</p>
        {supabaseConfigured() && <div className="mt-5 rounded-3xl bg-white p-5 text-ink"><PhoneLogin compact /></div>}
        {help}
        <Link href="/admin" className="mt-6 block text-center text-sm text-white/45">{t("app.staff")}</Link>
      </div>
    );
  }

  const db = await userClient();
  const [profile, fleet, mode, docsRes, doneRes] = await Promise.all([
    getProfile(me),
    getFleet(),
    getTripMode(),
    db.from("customer_documents").select("kind, status, created_at").eq("user_id", me.id).order("created_at", { ascending: false }),
    db.from("bookings").select("id", { count: "exact", head: true }).eq("user_id", me.id).eq("status", "completed"),
  ]);
  const completed = doneRes.count ?? 0;
  const tier = clubTier(completed);
  const next = CLUB_TIERS[CLUB_TIERS.findIndex((x) => x.id === tier.id) + 1];
  const docStatus = (kind: string) => (docsRes.data?.find((d) => d.kind === kind)?.status ?? "none") as "none" | "pending" | "verified" | "rejected";
  const favorites = profile.favorites.map((s) => fleet.find((v) => v.slug === s)).filter((v) => v != null);

  return (
    <div className="px-5 pt-[calc(env(safe-area-inset-top)+1.25rem)]">
      <header className="flex items-center gap-4">
        <span className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-cyan bg-navy text-2xl font-black text-cyan">
          {(me.fullName ?? "?").slice(0, 1).toUpperCase()}
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-2xl font-black">{me.fullName ?? t("tabs.profile")}</h1>
          <p className="text-sm text-white/55">{me.phone}</p>
        </div>
      </header>

      {/* Clube Chabango */}
      <section
        className="relative mt-6 overflow-hidden rounded-3xl p-5 shadow-xl"
        style={{ background: `linear-gradient(135deg, ${tier.colors[0]}, ${tier.colors[1]})` }}
        aria-label={t("app.club.title")}
      >
        <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/15 blur-2xl" />
        <div className="relative flex items-start justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-white/80">{t("app.club.title")}</p>
            <p className="mt-1 flex items-center gap-2 text-2xl font-black"><Crown size={22} />{t(`app.club.tiers.${tier.id}`)}</p>
          </div>
          <Image src="/brand/logo.webp" alt="" width={40} height={48} className="opacity-90" />
        </div>
        <p className="relative mt-4 text-sm text-white/90">{t("app.club.rentals", { count: completed })}</p>
        {next && (
          <>
            <div className="relative mt-2 h-2 overflow-hidden rounded-full bg-black/25">
              <div className="h-full rounded-full bg-white" style={{ width: `${Math.min(100, (completed / next.from) * 100)}%` }} />
            </div>
            <p className="relative mt-1 text-xs text-white/80">{t("app.club.toNext", { count: next.from - completed, tier: t(`app.club.tiers.${next.id}`) })}</p>
          </>
        )}
        <p className="relative mt-3 text-xs text-white/75">{t(`app.club.perks.${tier.id}`)}</p>
      </section>

      <Card id="modo" title={t("app.profile.mode")}>
        <ModePicker initial={mode ?? profile.tripMode ?? "leisure"} />
      </Card>

      <Card title={t("app.profile.documents")}>
        <div className="space-y-2">
          <DocumentUpload kind="id_card" status={docStatus("id_card")} />
          <DocumentUpload kind="passport" status={docStatus("passport")} />
          <DocumentUpload kind="licence" status={docStatus("licence")} />
        </div>
        <p className="mt-3 flex gap-2 text-xs text-white/45"><ShieldCheck size={14} className="shrink-0" />{t("app.profile.docsPrivacy")}</p>
      </Card>

      <Card title={t("app.profile.billing")}>
        <BillingForm initial={profile.billing} />
      </Card>

      <Card title={t("app.profile.addresses")}>
        <AddressesForm initial={profile.addresses} />
      </Card>

      <Card title={t("app.prefs.title")}>
        <PreferencesForm initial={profile.preferences} />
      </Card>

      <section className="mt-6">
        <h2 className="mb-3 text-lg font-black">{t("app.profile.favorites")}</h2>
        {favorites.length === 0 ? (
          <p className="a-card p-4 text-sm text-white/55">{t("app.profile.noFavorites")}</p>
        ) : (
          <div className="no-scrollbar -mx-5 flex gap-3 overflow-x-auto px-5">
            {favorites.map((v) => (
              <Link key={v.slug} href={`/app/frota/${v.slug}`} className="a-card w-40 shrink-0 p-3">
                <Image src={v.image} alt={v.name} width={240} height={140} unoptimized className="h-20 w-full object-contain" />
                <p className="mt-1 truncate text-sm font-bold">{v.name}</p>
                <p className="text-xs font-bold text-cyan">{v.pricePerDay != null ? formatKz(v.pricePerDay, locale) : t("common.onRequest")}</p>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="mt-6">
        <h2 className="mb-3 text-lg font-black">{t("notifications.title")}</h2>
        <NotificationToggle hint="customer" showTest dark />
      </section>

      <Link href="/app/viagens" className="a-card mt-6 flex items-center gap-3 p-4">
        <span className="flex-1 font-bold">{t("app.profile.receipts")}<span className="block text-sm font-normal text-white/55">{t("app.profile.receiptsText")}</span></span>
        <ChevronRight className="text-cyan" />
      </Link>

      {help}

      <form action={signOutCustomer} className="mt-6">
        <button className="a-btn-ghost w-full"><LogOut size={16} />{t("account.logout")}</button>
      </form>
      <Link href="/admin" className="mt-4 block text-center text-sm text-white/45">{t("app.staff")}</Link>
    </div>
  );
}
