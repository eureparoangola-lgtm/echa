import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Bell, ChevronRight, ShieldCheck, Mountain, Clock, Route, Users } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { getFleet } from "@/lib/fleet";
import { ANGOLA_ROUTES } from "@/lib/angola-routes";
import { CONVOY_PRESETS } from "@/lib/convoy";
import { formatKz } from "@/lib/format";

const TABS = ["weddings", "protocol", "tourism"] as const;
type Tab = (typeof TABS)[number];

/** Events, weddings, protocol and tourism as ready-made, bookable experiences. */
export default async function Events({ params, searchParams }: PageProps<"/[locale]/app/eventos">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const sp = await searchParams;
  const t = await getTranslations();
  const fleet = await getFleet();
  const tab: Tab = TABS.includes(sp.tab as Tab) ? (sp.tab as Tab) : "weddings";
  const car = (slug: string) => fleet.find((v) => v.slug === slug);
  const s500 = car("mercedes-s500-2025");
  const presetText = (p: readonly { slug: string; qty: number }[]) => p.map((i) => `${i.qty > 1 ? `${i.qty} ` : ""}${car(i.slug)?.name ?? i.slug}`).join(" + ");

  return (
    <div className="px-5 pt-[calc(env(safe-area-inset-top)+1rem)]">
      <header className="flex items-center justify-between">
        <Image src="/brand/logo.webp" alt="E.CHABANGO" width={44} height={52} />
        <Link href="/app/viagens" aria-label={t("tabs.trips")} className="flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-white/5 text-cyan"><Bell size={20} /></Link>
      </header>
      <h1 className="mt-4 text-3xl font-black">{t("app.events.title")}</h1>
      <p className="mt-1 text-cyan">{t("app.events.subtitle")}</p>

      <nav className="mt-5 grid grid-cols-3 rounded-full border border-white/10 bg-white/5 p-1" aria-label={t("app.events.title")}>
        {TABS.map((k) => (
          <Link
            key={k}
            href={{ pathname: "/app/eventos", query: { tab: k } }}
            aria-current={tab === k ? "page" : undefined}
            className={`rounded-full py-2.5 text-center text-sm font-bold transition ${tab === k ? "bg-gradient-to-r from-brand to-cyan text-white shadow-lg shadow-brand/30" : "text-white/60"}`}
          >
            {t(`app.events.tabs.${k}`)}
          </Link>
        ))}
      </nav>

      {tab === "weddings" && (
        <>
          <article className="relative mt-5 overflow-hidden rounded-3xl border border-cyan/25 bg-gradient-to-b from-navy to-night p-5">
            <div className="pointer-events-none absolute inset-x-0 top-8 mx-auto h-40 w-3/4 rounded-full bg-brand/30 blur-3xl" />
            <span className="a-badge relative">{t("app.events.vip")}</span>
            {s500 && <Image src={s500.image} alt={s500.name} width={600} height={360} unoptimized className="relative mx-auto mt-2 h-44 w-full object-contain drop-shadow-[0_24px_24px_rgba(0,0,0,0.6)]" />}
            <h2 className="relative mt-2 text-2xl font-black">{t("app.events.cortegeTitle")}</h2>
            <p className="relative mt-1 text-sm text-white/65">{presetText(CONVOY_PRESETS.wedding)} + {t("app.events.coordination")}</p>
            <Link href={{ pathname: "/app/eventos/cortejo", query: { preset: "wedding" } }} className="a-btn relative mt-4 w-full">{t("app.events.buildCortege")}</Link>
          </article>
          <ul className="mt-4 space-y-2 text-sm text-white/70">
            {[1, 2, 3].map((n) => (
              <li key={n} className="flex gap-2"><span className="text-cyan">✓</span>{t(`app.events.wedding${n}`)}</li>
            ))}
          </ul>
        </>
      )}

      {tab === "protocol" && (
        <>
          <article className="a-card mt-5 p-5">
            <ShieldCheck size={32} className="text-cyan" />
            <h2 className="mt-3 text-2xl font-black">{t("app.events.protocolTitle")}</h2>
            <p className="mt-1 text-white/65">{t("app.events.protocolText")}</p>
            <p className="mt-3 text-sm text-white/55">{t("app.events.suggested")}: {presetText(CONVOY_PRESETS.protocol)}</p>
            <Link href={{ pathname: "/app/eventos/cortejo", query: { preset: "protocol" } }} className="a-btn mt-4 w-full">{t("app.events.buildConvoy")}</Link>
          </article>
          <ul className="mt-4 space-y-2 text-sm text-white/70">
            {[1, 2, 3].map((n) => (
              <li key={n} className="flex gap-2"><span className="text-cyan">✓</span>{t(`app.events.protocol${n}`)}</li>
            ))}
          </ul>
          <Link href={{ pathname: "/app/reservar", query: { service: "transfer" } }} className="a-card mt-4 flex items-center gap-3 p-4">
            <Route className="text-cyan" />
            <span className="flex-1 font-bold">{t("app.quick.transfer.title")}<span className="block text-sm font-normal text-white/55">{t("app.quick.transfer.text")}</span></span>
            <ChevronRight className="text-cyan" />
          </Link>
        </>
      )}

      {tab === "tourism" && (
        <>
          <h2 className="mt-6 text-xl font-black">{t("app.events.routesTitle")}</h2>
          <div className="mt-3 grid grid-cols-2 gap-3">
            {ANGOLA_ROUTES.map((r) => {
              const best = car(r.vehicles[0]);
              return (
                <Link
                  key={r.slug}
                  href={{ pathname: "/app/reservar", query: { service: "with_driver", vehicle: r.vehicles[0], note: `${t("app.events.routeNote")}: ${t(`app.routes.${r.slug}.name`)}` } }}
                  className="relative flex aspect-[4/5] flex-col justify-between overflow-hidden rounded-3xl border border-white/10 p-3 active:scale-[0.98]"
                  style={{ background: `linear-gradient(160deg, ${r.colors[0]}, ${r.colors[1]})` }}
                >
                  <span className="self-start rounded-lg bg-black/35 px-2 py-1 text-[11px] font-bold backdrop-blur">
                    {r.road === "offroad" ? "4x4 · " : ""}{t(`app.routes.duration.${r.duration}`)}
                  </span>
                  <Mountain className="absolute right-3 top-10 text-white/15" size={72} />
                  <span>
                    <span className="block text-lg font-black leading-tight drop-shadow">{t(`app.routes.${r.slug}.name`)}</span>
                    <span className="block text-xs text-white/80">{t(`app.routes.${r.slug}.region`)}</span>
                    {best && <span className="mt-1 block truncate text-[11px] text-cyan">→ {best.name}</span>}
                  </span>
                </Link>
              );
            })}
          </div>
          <p className="mt-3 flex items-center gap-2 text-xs text-white/50"><Clock size={14} />{t("app.events.routesNote")}</p>
        </>
      )}

      <Link href={{ pathname: "/app/eventos", query: { tab: tab === "protocol" ? "weddings" : "protocol" } }} className="a-card mt-6 flex items-center gap-3 border-cyan/25 p-4">
        {tab === "protocol" ? <Users className="text-cyan" /> : <ShieldCheck className="text-cyan" />}
        <span className="flex-1 text-sm">
          <span className="font-bold">{tab === "protocol" ? t("app.events.cortegeTitle") : t("app.events.protocolTitle")}</span>
          <span className="text-white/55"> · {tab === "protocol" ? t("app.events.tabs.weddings") : t("app.events.protocolShort")}</span>
        </span>
        <ChevronRight className="text-cyan" />
      </Link>
      {s500?.pricePerDay != null && tab === "weddings" && (
        <p className="mt-3 text-center text-xs text-white/40">{t("app.events.fromPrice", { price: formatKz(s500.pricePerDay, locale) })}</p>
      )}
    </div>
  );
}
