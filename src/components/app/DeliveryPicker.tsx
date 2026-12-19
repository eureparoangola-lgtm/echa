"use client";
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { ChevronDown, MapPin } from "lucide-react";

export const DELIVERY_KEY = "ech-delivery";
const PLACES = ["office", "airport_aiaan", "talatona", "kilamba", "ilha", "viana", "benfica"] as const;

/** "Entrega em": where the car should be delivered. Remembered on this phone; prefills the booking. */
export function DeliveryPicker({ saved }: { saved: string[] }) {
  const t = useTranslations("app.delivery");
  const [value, setValue] = useState("office");

  useEffect(() => {
    const v = localStorage.getItem(DELIVERY_KEY);
    if (v) setValue(v);
  }, []);

  const label = (v: string) => ((PLACES as readonly string[]).includes(v) ? t(`places.${v}`) : v);

  return (
    <label className="relative block min-w-0">
      <span className="block text-xs text-white/55">{t("label")}</span>
      <span className="flex items-center gap-1.5 text-[15px] font-bold">
        <MapPin size={16} className="shrink-0 text-cyan" />
        <span className="truncate">{label(value)}</span>
        <ChevronDown size={16} className="shrink-0 text-cyan" />
      </span>
      <select
        className="absolute inset-0 opacity-0"
        value={value}
        onChange={(e) => {
          setValue(e.target.value);
          localStorage.setItem(DELIVERY_KEY, e.target.value);
        }}
        aria-label={t("label")}
      >
        {PLACES.map((p) => (
          <option key={p} value={p}>{t(`places.${p}`)}</option>
        ))}
        {saved.filter((s) => !(PLACES as readonly string[]).includes(s)).map((s) => (
          <option key={s} value={s}>{s}</option>
        ))}
      </select>
    </label>
  );
}
