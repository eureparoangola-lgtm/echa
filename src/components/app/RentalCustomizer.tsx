"use client";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { formatKz } from "@/lib/format";
import { EXTRA_PRICES, type Extra } from "@/lib/extras";
import type { Vehicle } from "@/lib/types";

const OPTIONS: Extra[] = ["wifi", "decoration", "escort", "child_seat"];

function Toggle({ on, onChange, disabled, label }: { on: boolean; onChange: (v: boolean) => void; disabled?: boolean; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!on)}
      className={`relative h-8 w-14 shrink-0 rounded-full transition disabled:opacity-60 ${on ? "bg-gradient-to-r from-brand to-cyan" : "bg-white/15"}`}
    >
      <span className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-all ${on ? "left-7" : "left-1"}`} />
    </button>
  );
}

/** "Personalizar aluguer": chauffeur and extras, with the price per day updated as you toggle. */
export function RentalCustomizer({
  vehicle,
  driverFeePerDay,
  defaults,
}: {
  vehicle: Vehicle;
  driverFeePerDay: number | null;
  defaults: { driver: boolean; extras: string[] };
}) {
  const t = useTranslations();
  const locale = useLocale();
  const [driver, setDriver] = useState(!vehicle.selfDrive || defaults.driver);
  const [extras, setExtras] = useState<Extra[]>(OPTIONS.filter((x) => defaults.extras.includes(x)));

  const price = (x: Extra) => {
    const p = EXTRA_PRICES[x];
    if (p.kz == null) return t("app.custom.priceToConfirm");
    if (p.kz === 0) return t("app.custom.free");
    return `+${formatKz(p.kz, locale)}${p.per === "day" ? `/${t("common.perDay")}` : ""}`;
  };

  let perDay: number | null = vehicle.pricePerDay;
  let toConfirm = false;
  if (perDay != null && driver) {
    if (driverFeePerDay == null) toConfirm = true;
    else perDay += driverFeePerDay;
  }
  for (const x of extras) {
    const p = EXTRA_PRICES[x];
    if (p.kz == null) toConfirm = true;
    else if (perDay != null && p.per === "day") perDay += p.kz;
  }

  const set = (x: Extra, on: boolean) => setExtras((prev) => (on ? [...prev, x] : prev.filter((e) => e !== x)));
  const href = {
    pathname: "/app/reservar" as const,
    query: { vehicle: vehicle.slug, service: driver ? "with_driver" : "self_drive", ...(extras.length ? { extras: extras.join(",") } : {}) },
  };

  return (
    <>
      <h2 className="mt-7 text-xl font-black">{t("app.custom.title")}</h2>
      <ul className="a-card mt-3 divide-y divide-white/10">
        <li className="flex items-center gap-4 p-4">
          <Toggle on={driver} onChange={setDriver} disabled={!vehicle.selfDrive} label={t("app.custom.driver")} />
          <div className="min-w-0 flex-1">
            <p className="font-bold">{t("app.custom.driver")}</p>
            <p className="text-sm text-white/55">
              {vehicle.selfDrive ? t("app.custom.driverText") : t("common.withDriverOnly")} ·{" "}
              {driverFeePerDay != null ? `+${formatKz(driverFeePerDay, locale)}/${t("common.perDay")}` : t("app.custom.priceToConfirm")}
            </p>
          </div>
        </li>
        {OPTIONS.map((x) => (
          <li key={x} className="flex items-center gap-4 p-4">
            <Toggle on={extras.includes(x)} onChange={(v) => set(x, v)} label={t(`app.extras.${x}.title`)} />
            <div className="min-w-0 flex-1">
              <p className="font-bold">{t(`app.extras.${x}.title`)}</p>
              <p className="text-sm text-white/55">{t(`app.extras.${x}.text`)} · {price(x)}</p>
            </div>
          </li>
        ))}
      </ul>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-night/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl">
        <div className="mx-auto flex max-w-lg items-center gap-4 px-5 py-3">
          <div className="min-w-0 flex-1">
            {vehicle.listPricePerDay != null && vehicle.pricePerDay != null && vehicle.listPricePerDay > vehicle.pricePerDay && !driver && extras.length === 0 && (
              <p className="text-xs text-white/40 line-through">{formatKz(vehicle.listPricePerDay, locale)}</p>
            )}
            <p className="truncate text-xl font-black text-cyan">
              {perDay != null ? `${formatKz(perDay, locale)}/${t("common.perDay")}` : t("common.onRequest")}
            </p>
            {toConfirm && perDay != null && <p className="text-[11px] text-white/50">{t("app.custom.plusToConfirm")}</p>}
          </div>
          <Link href={href} className="a-btn px-6 py-3.5">
            {vehicle.pricePerDay == null ? t("vehicle.askQuote") : t("app.bookNow")}
          </Link>
        </div>
      </div>
    </>
  );
}
