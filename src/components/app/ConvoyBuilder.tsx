"use client";
import { useMemo, useState } from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { ArrowLeft, Minus, Plus } from "lucide-react";
import { Link, useRouter } from "@/i18n/navigation";
import { CONVOY_GROUPS, MAX_CONVOY_QTY, convoyPerDay } from "@/lib/convoy";
import { formatKz } from "@/lib/format";
import type { Vehicle } from "@/lib/types";

/**
 * Cortejo / convoy builder: pick the main car, escort SUVs and guest vans, with quantities.
 * Sends a single booking (one master itinerary) that the team quotes.
 */
export function ConvoyBuilder({ fleet, preset, initial }: { fleet: Vehicle[]; preset: "wedding" | "protocol"; initial: Record<string, number> }) {
  const t = useTranslations();
  const locale = useLocale();
  const router = useRouter();
  const [qty, setQty] = useState<Record<string, number>>(initial);
  const [decoration, setDecoration] = useState(preset === "wedding");

  const items = useMemo(() => Object.entries(qty).filter(([, n]) => n > 0).map(([slug, n]) => ({ slug, qty: n })), [qty]);
  const perDay = convoyPerDay(items, fleet);
  const cars = items.reduce((s, i) => s + i.qty, 0);
  const seats = items.reduce((s, i) => s + (fleet.find((v) => v.slug === i.slug)?.seats ?? 0) * i.qty, 0);
  const change = (slug: string, d: number) => setQty((q) => ({ ...q, [slug]: Math.max(0, Math.min(MAX_CONVOY_QTY, (q[slug] ?? 0) + d)) }));

  const go = () => {
    const service = preset === "wedding" ? "event" : "protocol";
    const extras = [decoration && "decoration", preset === "protocol" && "escort"].filter(Boolean).join(",");
    router.push({
      pathname: "/app/reservar",
      query: { service, convoy: items.map((i) => `${i.slug}:${i.qty}`).join(","), ...(extras ? { extras } : {}) },
    });
  };

  return (
    <div className="pb-40">
      <header className="flex items-center gap-3 px-5 pb-2 pt-[calc(env(safe-area-inset-top)+0.75rem)]">
        <Link href={{ pathname: "/app/eventos", query: { tab: preset === "wedding" ? "weddings" : "protocol" } }} aria-label={t("app.back")} className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/5">
          <ArrowLeft size={18} />
        </Link>
        <h1 className="text-2xl font-black">{preset === "wedding" ? t("app.events.cortegeTitle") : t("app.events.protocolTitle")}</h1>
      </header>
      <p className="px-5 text-sm text-white/60">{t("app.convoy.intro")}</p>

      {(Object.keys(CONVOY_GROUPS) as (keyof typeof CONVOY_GROUPS)[]).map((group) => (
        <section key={group} className="mt-6 px-5">
          <h2 className="a-label">{t(`app.convoy.groups.${group}.${preset}`)}</h2>
          <ul className="space-y-2">
            {CONVOY_GROUPS[group].map((slug) => {
              const v = fleet.find((x) => x.slug === slug);
              if (!v) return null;
              const n = qty[slug] ?? 0;
              return (
                <li key={slug} className={`a-card flex items-center gap-3 p-3 ${n > 0 ? "border-cyan/50" : ""}`}>
                  <Image src={v.image} alt="" width={160} height={96} unoptimized className="h-12 w-20 object-contain" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold">{v.name}</p>
                    <p className="text-xs text-white/55">
                      {t("app.short.seats", { count: v.seats })} · {v.pricePerDay != null ? `${formatKz(v.pricePerDay, locale)}/${t("common.perDay")}` : t("common.onRequest")}
                    </p>
                  </div>
                  <button type="button" onClick={() => change(slug, -1)} disabled={n === 0} aria-label={`- ${v.name}`} className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 disabled:opacity-30"><Minus size={16} /></button>
                  <span className="w-5 text-center font-black">{n}</span>
                  <button type="button" onClick={() => change(slug, 1)} aria-label={`+ ${v.name}`} className="flex h-9 w-9 items-center justify-center rounded-full bg-brand"><Plus size={16} /></button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}

      <label className="a-card mx-5 mt-6 flex items-center justify-between p-4">
        <span>
          <span className="block font-bold">{t("app.extras.decoration.title")}</span>
          <span className="block text-sm text-white/55">{t("app.extras.decoration.text")}</span>
        </span>
        <input type="checkbox" checked={decoration} onChange={(e) => setDecoration(e.target.checked)} className="h-6 w-6 accent-cyan" />
      </label>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-night/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl">
        <div className="mx-auto flex max-w-lg items-center gap-4 px-5 py-3">
          <div className="min-w-0 flex-1">
            <p className="text-xs text-white/55">{t("app.convoy.summary", { cars, seats })}</p>
            <p className="truncate text-lg font-black text-cyan">{perDay != null ? `${formatKz(perDay, locale)}/${t("common.perDay")}` : t("common.onRequest")}</p>
            <p className="text-[11px] text-white/45">{t("app.convoy.indicativeShort")}</p>
          </div>
          <button type="button" onClick={go} disabled={cars === 0} className="a-btn px-6 py-3.5">{t("app.convoy.continue")}</button>
        </div>
      </div>
    </div>
  );
}
