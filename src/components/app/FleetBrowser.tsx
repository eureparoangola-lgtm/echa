"use client";
import { useMemo, useState } from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { Users, Cog, Briefcase, Mountain, KeyRound, Check, Columns2 } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { formatKz } from "@/lib/format";
import { roadGrade } from "@/lib/vehicle-profile";
import type { Category, Vehicle } from "@/lib/types";

const USAGE = ["selfDrive", "offroad", "seven"] as const;
type Usage = (typeof USAGE)[number];
const MAX_COMPARE = 3;

export function FleetBrowser({ fleet, categories, initialCategory }: { fleet: Vehicle[]; categories: Category[]; initialCategory: Category | null }) {
  const t = useTranslations();
  const locale = useLocale();
  const [cat, setCat] = useState<Category | null>(initialCategory);
  const [usage, setUsage] = useState<Set<Usage>>(new Set());
  const [compare, setCompare] = useState<string[]>([]);

  const shown = useMemo(
    () =>
      fleet.filter(
        (v) =>
          (!cat || v.category === cat) &&
          (!usage.has("selfDrive") || v.selfDrive) &&
          (!usage.has("offroad") || roadGrade(v) === "province") &&
          (!usage.has("seven") || v.seats >= 7),
      ),
    [fleet, cat, usage],
  );

  const toggleUsage = (u: Usage) =>
    setUsage((prev) => {
      const next = new Set(prev);
      if (next.has(u)) next.delete(u);
      else next.add(u);
      return next;
    });
  const toggleCompare = (slug: string) =>
    setCompare((prev) => (prev.includes(slug) ? prev.filter((s) => s !== slug) : prev.length >= MAX_COMPARE ? prev : [...prev, slug]));

  const usageIcon = { selfDrive: KeyRound, offroad: Mountain, seven: Users } as const;

  return (
    <>
      <div className="no-scrollbar -mx-5 mt-5 flex gap-2 overflow-x-auto px-5">
        <button type="button" onClick={() => setCat(null)} className={`a-chip ${!cat ? "a-chip-on" : ""}`} aria-pressed={!cat}>
          {t("categories.all")}
        </button>
        {categories.map((c) => (
          <button key={c} type="button" onClick={() => setCat(c)} className={`a-chip ${cat === c ? "a-chip-on" : ""}`} aria-pressed={cat === c}>
            {t(`categories.${c}`)}
          </button>
        ))}
      </div>
      <div className="no-scrollbar -mx-5 mt-2 flex gap-2 overflow-x-auto px-5">
        {USAGE.map((u) => {
          const Icon = usageIcon[u];
          const on = usage.has(u);
          return (
            <button key={u} type="button" onClick={() => toggleUsage(u)} aria-pressed={on} className={`a-chip border-cyan/30 ${on ? "bg-cyan/20 text-cyan" : ""}`}>
              <Icon size={16} className="text-cyan" />
              {t(`app.fleet.usage.${u}`)}
            </button>
          );
        })}
      </div>

      <p className="mt-4 text-sm text-white/50">{t("fleet.count", { count: shown.length })}</p>

      {shown.length === 0 ? (
        <p className="py-16 text-center text-white/50">{t("fleet.empty")}</p>
      ) : (
        <ul className="mt-3 space-y-3">
          {shown.map((v, i) => {
            const grade = roadGrade(v);
            const picked = compare.includes(v.slug);
            return (
              <li key={v.slug} className={`a-card flex overflow-hidden ${picked ? "border-cyan/60" : ""}`}>
                <Link href={`/app/frota/${v.slug}`} className="flex w-[38%] shrink-0 items-center bg-gradient-to-br from-navy to-night p-2">
                  <Image src={v.image} alt={v.name} width={300} height={180} unoptimized priority={i < 3} className="h-28 w-full object-contain drop-shadow-[0_14px_12px_rgba(0,0,0,0.5)]" />
                </Link>
                <div className="min-w-0 flex-1 p-3.5">
                  <span className="a-badge">{t(`app.grade.${grade}`)}</span>
                  <Link href={`/app/frota/${v.slug}`} className="mt-1.5 block truncate font-bold">{v.name}</Link>
                  <p className="mt-1 flex flex-wrap gap-x-2.5 text-xs text-white/55">
                    <span className="flex items-center gap-1"><Users size={12} />{v.seats}</span>
                    <span className="flex items-center gap-1"><Briefcase size={12} />{v.bags}</span>
                    <span className="flex items-center gap-1"><Cog size={12} />{t(`common.${v.transmission}`)}</span>
                  </p>
                  {v.listPricePerDay != null && v.pricePerDay != null && v.listPricePerDay > v.pricePerDay && (
                    <p className="mt-1.5 text-xs text-white/40 line-through">{formatKz(v.listPricePerDay, locale)}</p>
                  )}
                  <div className="flex items-center justify-between gap-2">
                    <p className="whitespace-nowrap text-[15px] font-black text-cyan">
                      {v.pricePerDay != null ? formatKz(v.pricePerDay, locale) : t("common.onRequest")}
                      {v.pricePerDay != null && <span className="text-[11px] font-medium text-white/50">/{t("common.perDay")}</span>}
                    </p>
                    <button
                      type="button"
                      onClick={() => toggleCompare(v.slug)}
                      aria-pressed={picked}
                      disabled={!picked && compare.length >= MAX_COMPARE}
                      className={`flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold disabled:opacity-40 ${picked ? "border-cyan bg-cyan text-night" : "border-cyan/50 text-cyan"}`}
                    >
                      {picked && <Check size={12} strokeWidth={3} />}
                      {t("app.fleet.compare")}
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {compare.length > 0 && (
        <div className="fixed inset-x-0 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-40 px-5">
          <div className="mx-auto flex max-w-lg items-center gap-3 rounded-full border border-cyan/40 bg-navy/95 p-2 pl-5 shadow-2xl backdrop-blur">
            <Columns2 size={18} className="text-cyan" />
            <span className="flex-1 text-sm font-semibold">{t("app.fleet.selected", { count: compare.length, max: MAX_COMPARE })}</span>
            <button type="button" onClick={() => setCompare([])} className="px-2 text-xs text-white/60">{t("app.fleet.clear")}</button>
            <Link
              href={{ pathname: "/app/frota/comparar", query: { v: compare.join(",") } }}
              className={`a-btn px-5 py-2.5 ${compare.length < 2 ? "pointer-events-none opacity-50" : ""}`}
              aria-disabled={compare.length < 2}
            >
              {t("app.fleet.compareNow")}
            </Link>
          </div>
        </div>
      )}
    </>
  );
}
