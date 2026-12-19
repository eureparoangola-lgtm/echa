import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Bell, ChevronRight, Users, Cog, Briefcase, PlaneLanding, Gem, ShieldCheck, MountainSnow, Car, UserRound, CalendarHeart } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { getFleet } from "@/lib/fleet";
import { getCustomer } from "@/lib/auth";
import { getTripMode } from "@/lib/mode";
import { getProfile } from "@/lib/profile";
import { formatKz } from "@/lib/format";
import { MODE_CONFIG, type QuickLink } from "@/lib/trip-modes";
import { CATEGORIES } from "@/lib/types";
import { SmartSearch } from "@/components/app/SmartSearch";
import { DeliveryPicker } from "@/components/app/DeliveryPicker";

const QUICK: Record<QuickLink, { href: string | { pathname: string; query: Record<string, string> }; Icon: typeof Car }> = {
  selfDrive: { href: { pathname: "/app/reservar", query: { service: "self_drive" } }, Icon: Car },
  withDriver: { href: { pathname: "/app/reservar", query: { service: "with_driver" } }, Icon: UserRound },
  transfer: { href: { pathname: "/app/reservar", query: { service: "transfer" } }, Icon: PlaneLanding },
  protocol: { href: { pathname: "/app/eventos", query: { tab: "protocol" } }, Icon: ShieldCheck },
  events: { href: "/app/eventos", Icon: CalendarHeart },
  wedding: { href: "/app/eventos/cortejo", Icon: Gem },
  tourism: { href: { pathname: "/app/eventos", query: { tab: "tourism" } }, Icon: MountainSnow },
};

export default async function AppHome({ params }: PageProps<"/[locale]/app/inicio">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  const [fleet, me] = await Promise.all([getFleet(), getCustomer()]);
  const profile = await getProfile(me);
  const mode = (await getTripMode()) ?? profile.tripMode ?? "leisure";
  const cfg = MODE_CONFIG[mode];

  const featured = cfg.featured.map((s) => fleet.find((v) => v.slug === s)).filter((v) => v != null);
  const [hero, ...more] = featured.length ? featured : fleet.slice(0, 4);
  const cats = [...cfg.categories, ...CATEGORIES.filter((c) => !cfg.categories.includes(c))].filter((c) => fleet.some((v) => v.category === c));
  const firstName = me?.fullName?.split(" ")[0];

  return (
    <div className="px-5 pt-[calc(env(safe-area-inset-top)+1rem)]">
      <header className="flex items-center gap-3">
        <Image src="/brand/logo.webp" alt="E.CHABANGO" width={44} height={52} priority />
        <div className="min-w-0 flex-1">
          <DeliveryPicker saved={profile.addresses.map((a) => a.address)} />
        </div>
        <Link href="/app/viagens" aria-label={t("app.home.trips")} className="relative flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-white/5 text-cyan">
          <Bell size={20} />
        </Link>
      </header>

      <p className="mt-5 text-sm text-white/60">
        {firstName ? t("app.home.hello", { name: firstName }) : t("app.home.helloGuest")} · <span className="text-cyan">{t(`app.modes.${mode}.title`)}</span>
      </p>
      <div className="mt-3">
        <SmartSearch fleet={fleet} />
      </div>

      <nav className="no-scrollbar -mx-5 mt-5 flex gap-2 overflow-x-auto px-5" aria-label={t("fleet.title")}>
        <Link href="/app/frota" className="a-chip a-chip-on">{t("categories.all")}</Link>
        {cats.map((c) => (
          <Link key={c} href={{ pathname: "/app/frota", query: { cat: c } }} className="a-chip">{t(`categories.${c}`)}</Link>
        ))}
      </nav>

      <div className="mt-7 flex items-center justify-between">
        <h2 className="text-xl font-black">{t("app.home.featured")}</h2>
        <Link href="/app/frota" className="flex items-center text-sm font-semibold text-cyan">{t("app.home.seeFleet")}<ChevronRight size={16} /></Link>
      </div>

      {hero && (
        <Link href={`/app/frota/${hero.slug}`} className="relative mt-3 block overflow-hidden rounded-3xl border border-cyan/25 bg-gradient-to-b from-navy to-night p-5 active:scale-[0.99]">
          <div className="pointer-events-none absolute inset-x-0 top-10 mx-auto h-40 w-3/4 rounded-full bg-brand/30 blur-3xl" />
          {hero.featured && <span className="a-badge relative">{t("app.home.badgeNew")}</span>}
          <Image src={hero.image} alt={hero.name} width={600} height={360} unoptimized priority className="relative mx-auto mt-2 h-44 w-full object-contain drop-shadow-[0_24px_24px_rgba(0,0,0,0.55)]" />
          <h3 className="relative mt-2 text-2xl font-black">{hero.name}</h3>
          <p className="relative mt-1 flex flex-wrap gap-x-3 text-sm text-white/60">
            <span className="flex items-center gap-1"><Users size={14} />{t("app.short.seats", { count: hero.seats })}</span>
            <span className="flex items-center gap-1"><Cog size={14} />{t(`common.${hero.transmission}`)}</span>
            <span className="flex items-center gap-1"><Briefcase size={14} />{t("app.short.bags", { count: hero.bags })}</span>
          </p>
          <p className="relative mt-3 flex flex-wrap gap-2">
            <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-cyan">{t("common.freeDelivery")}</span>
            <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-cyan">{t("common.freeCancellation")}</span>
          </p>
          <div className="relative mt-4 flex items-end justify-between">
            <div>
              {hero.listPricePerDay != null && hero.pricePerDay != null && hero.listPricePerDay > hero.pricePerDay && (
                <p className="text-sm text-white/40 line-through">{formatKz(hero.listPricePerDay, locale)}</p>
              )}
              <p className="text-2xl font-black text-cyan">
                {hero.pricePerDay != null ? `${formatKz(hero.pricePerDay, locale)}/${t("common.perDay")}` : t("common.onRequest")}
              </p>
            </div>
            <span className="a-btn px-6">{t("app.book")}</span>
          </div>
        </Link>
      )}

      {more.length > 0 && (
        <div className="no-scrollbar -mx-5 mt-3 flex snap-x gap-3 overflow-x-auto px-5">
          {more.map((v) => (
            <Link key={v.slug} href={`/app/frota/${v.slug}`} className="a-card w-48 shrink-0 snap-start p-3 active:scale-[0.98]">
              <Image src={v.image} alt={v.name} width={300} height={180} unoptimized className="h-24 w-full object-contain" />
              <p className="mt-1 truncate text-sm font-bold">{v.name}</p>
              <p className="text-sm font-black text-cyan">{v.pricePerDay != null ? formatKz(v.pricePerDay, locale) : t("common.onRequest")}</p>
            </Link>
          ))}
        </div>
      )}

      <h2 className="mt-8 text-xl font-black">{t("app.home.quick")}</h2>
      <div className="mt-3 grid grid-cols-2 gap-3">
        {cfg.quick.map((q) => {
          const { href, Icon } = QUICK[q];
          return (
            <Link key={q} href={href as never} className="a-card flex items-center gap-3 p-4 active:scale-[0.98]">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand/20 text-cyan"><Icon size={22} /></span>
              <span className="min-w-0">
                <span className="block text-sm font-bold leading-tight">{t(`app.quick.${q}.title`)}</span>
                <span className="block truncate text-xs text-white/55">{t(`app.quick.${q}.text`)}</span>
              </span>
            </Link>
          );
        })}
      </div>

      <Link href="/app/perfil#modo" className="mt-6 block text-center text-xs text-white/45">
        {t("app.home.changeMode")}
      </Link>
    </div>
  );
}
