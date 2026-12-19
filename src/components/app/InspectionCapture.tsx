"use client";
import { useRef, useState, useTransition } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Camera, Check, Loader2 } from "lucide-react";
import { useRouter } from "@/i18n/navigation";
import { shrinkPhoto } from "./shrink";

export type InspectionPhoto = { shot: string; stage: string; url: string | null; at: string; by: string };
const SHOTS = ["front", "back", "left", "right", "odometer", "fuel"] as const;

/**
 * Vistoria digital: guided photos of the four sides, the odometer and the fuel gauge, each
 * time-stamped by the server, at pickup and at return.
 */
export function InspectionCapture({
  action,
  fields,
  photos,
}: {
  action: (fd: FormData) => Promise<{ ok: boolean }>;
  fields: Record<string, string>;
  photos: InspectionPhoto[];
}) {
  const t = useTranslations("app.inspection");
  const locale = useLocale();
  const router = useRouter();
  const [stage, setStage] = useState<"pickup" | "return">("pickup");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState(false);
  const [, startRefresh] = useTransition();
  const input = useRef<HTMLInputElement>(null);
  const target = useRef<string>("front");

  const take = (shot: string) => {
    target.current = shot;
    input.current?.click();
  };
  const onFile = async (file: File | undefined) => {
    if (!file) return;
    const shot = target.current;
    setBusy(shot);
    setError(false);
    const fd = new FormData();
    for (const [k, v] of Object.entries(fields)) fd.set(k, v);
    fd.set("stage", stage);
    fd.set("shot", shot);
    fd.set("photo", await shrinkPhoto(file));
    const r = await action(fd).catch(() => ({ ok: false }));
    setBusy(null);
    if (!r.ok) setError(true);
    startRefresh(() => router.refresh());
    if (input.current) input.current.value = "";
  };

  const fmt = new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "pt-AO", { dateStyle: "short", timeStyle: "short", timeZone: "Africa/Luanda" });
  const done = SHOTS.filter((s) => photos.some((p) => p.stage === stage && p.shot === s)).length;

  return (
    <div>
      <div className="flex gap-2">
        {(["pickup", "return"] as const).map((s) => (
          <button key={s} type="button" onClick={() => setStage(s)} aria-pressed={stage === s} className={`a-chip py-1.5 text-xs ${stage === s ? "a-chip-on" : ""}`}>
            {t(`stage.${s}`)}
          </button>
        ))}
        <span className="ml-auto self-center text-xs text-white/50">{done}/{SHOTS.length}</span>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2">
        {SHOTS.map((shot) => {
          const list = photos.filter((p) => p.stage === stage && p.shot === shot);
          const last = list[list.length - 1];
          return (
            <button
              key={shot}
              type="button"
              onClick={() => take(shot)}
              disabled={busy != null}
              className="relative flex aspect-square flex-col items-center justify-center overflow-hidden rounded-2xl border border-dashed border-white/20 bg-white/5 text-center text-[11px] font-semibold"
            >
              {last?.url ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={last.url} alt={t(`shots.${shot}`)} className="absolute inset-0 h-full w-full object-cover" />
                  <span className="absolute inset-x-0 bottom-0 bg-black/70 px-1 py-0.5 text-[10px]">
                    <Check size={10} className="mr-0.5 inline text-emerald-300" />
                    {t(`shots.${shot}`)} · {fmt.format(new Date(last.at))}
                  </span>
                </>
              ) : busy === shot ? (
                <Loader2 className="animate-spin text-cyan" />
              ) : (
                <>
                  <Camera size={20} className="mb-1 text-cyan" />
                  {t(`shots.${shot}`)}
                </>
              )}
            </button>
          );
        })}
      </div>
      {error && <p className="mt-2 text-sm text-red-300">{t("error")}</p>}
      <p className="mt-2 text-xs text-white/45">{t("hint")}</p>
      <input ref={input} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
    </div>
  );
}
