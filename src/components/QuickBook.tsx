"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { SERVICES, type Service } from "@/lib/types";
import { defaultRange } from "@/lib/dates";

export function QuickBook() {
  const t = useTranslations();
  const router = useRouter();
  const [range] = useState(defaultRange);
  const [service, setService] = useState<Service>("self_drive");
  const [start, setStart] = useState(range.start);
  const [end, setEnd] = useState(range.end);

  return (
    <form
      className="grid gap-3 rounded-2xl bg-white p-4 text-ink shadow-2xl shadow-black/20 sm:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1fr_auto] lg:items-end"
      onSubmit={(e) => {
        e.preventDefault();
        router.push({ pathname: "/reservar", query: { service, start, end } });
      }}
    >
      <label className="sm:col-span-2 lg:col-span-1">
        <span className="label">{t("home.quickService")}</span>
        <select className="field" value={service} onChange={(e) => setService(e.target.value as Service)}>
          {SERVICES.map((s) => (
            <option key={s} value={s}>{t(`services.${s}`)}</option>
          ))}
        </select>
      </label>
      <label>
        <span className="label">{t("home.quickStart")}</span>
        <input type="datetime-local" className="field" value={start} onChange={(e) => setStart(e.target.value)} required />
      </label>
      <label>
        <span className="label">{t("home.quickEnd")}</span>
        <input type="datetime-local" className="field" value={end} min={start} onChange={(e) => setEnd(e.target.value)} required />
      </label>
      <button type="submit" className="btn-primary sm:col-span-2 lg:col-span-1">{t("home.quickCta")}</button>
    </form>
  );
}
