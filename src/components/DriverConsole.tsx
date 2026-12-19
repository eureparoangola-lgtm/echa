"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { Navigation, KeyRound, Undo2, Radio } from "lucide-react";
import { useRouter } from "@/i18n/navigation";
import { driverLocation, driverStage } from "@/lib/actions/trip";

/** Driver's controls: share the car's location, mark on the way, hand over with the customer's code, return. */
export function DriverConsole({ token, stage, closed }: { token: string; stage: string | null; closed: boolean }) {
  const t = useTranslations("driver");
  const router = useRouter();
  const [sharing, setSharing] = useState(false);
  const [lastSent, setLastSent] = useState<Date | null>(null);
  const [geoError, setGeoError] = useState(false);
  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState(false);
  const [pending, start] = useTransition();
  const watch = useRef<number | null>(null);
  const lastAt = useRef(0);
  const lock = useRef<{ release: () => Promise<void> } | null>(null);

  useEffect(() => () => {
    if (watch.current != null) navigator.geolocation.clearWatch(watch.current);
    lock.current?.release().catch(() => undefined);
  }, []);

  const share = async () => {
    if (sharing) {
      if (watch.current != null) navigator.geolocation.clearWatch(watch.current);
      watch.current = null;
      lock.current?.release().catch(() => undefined);
      setSharing(false);
      return;
    }
    if (!navigator.geolocation) return setGeoError(true);
    setGeoError(false);
    setSharing(true);
    // Keep the screen on while sharing, where the browser allows it.
    try {
      lock.current = await (navigator as unknown as { wakeLock?: { request: (t: string) => Promise<{ release: () => Promise<void> }> } }).wakeLock?.request("screen") ?? null;
    } catch {}
    watch.current = navigator.geolocation.watchPosition(
      async (p) => {
        const now = Date.now();
        if (now - lastAt.current < 12000) return;
        lastAt.current = now;
        const r = await driverLocation(token, p.coords.latitude, p.coords.longitude).catch(() => ({ ok: false }));
        if (r.ok) setLastSent(new Date());
      },
      () => {
        setGeoError(true);
        setSharing(false);
      },
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 20000 },
    );
  };

  const move = (s: "en_route" | "delivered" | "returned") =>
    start(async () => {
      setCodeError(false);
      const r = await driverStage(token, s, code);
      if (r.error === "code") setCodeError(true);
      if (r.ok && s === "en_route" && !sharing) share();
      router.refresh();
    });

  if (closed) return <p className="a-card p-4 text-white/70">{t("closed")}</p>;

  return (
    <div className="space-y-3">
      <button type="button" onClick={share} className={`flex w-full items-center gap-3 rounded-3xl border p-4 text-left ${sharing ? "border-emerald-400/60 bg-emerald-400/10" : "border-white/10 bg-white/5"}`}>
        <Radio className={sharing ? "animate-pulse text-emerald-300" : "text-cyan"} />
        <span className="flex-1">
          <span className="block font-bold">{sharing ? t("sharing") : t("share")}</span>
          <span className="block text-xs text-white/55">
            {geoError ? t("geoError") : lastSent ? t("lastSent", { time: lastSent.toLocaleTimeString() }) : t("shareHint")}
          </span>
        </span>
      </button>

      {stage == null && (
        <button type="button" disabled={pending} onClick={() => move("en_route")} className="a-btn w-full py-4"><Navigation size={18} />{t("enRoute")}</button>
      )}
      {(stage == null || stage === "en_route") && (
        <div className="a-card p-4">
          <p className="flex items-center gap-2 font-bold"><KeyRound size={18} className="text-cyan" />{t("handover")}</p>
          <p className="mt-1 text-sm text-white/55">{t("handoverHint")}</p>
          <div className="mt-3 flex gap-2">
            <input
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              inputMode="numeric"
              autoComplete="off"
              placeholder="000000"
              aria-label={t("code")}
              className="a-field min-w-0 flex-1 text-center font-mono text-xl tracking-[0.3em]"
            />
            <button type="button" disabled={pending || code.length !== 6} onClick={() => move("delivered")} className="a-btn px-5">{t("confirm")}</button>
          </div>
          {codeError && <p className="mt-2 text-sm text-red-300">{t("codeError")}</p>}
        </div>
      )}
      {stage === "delivered" && (
        <button type="button" disabled={pending} onClick={() => move("returned")} className="a-btn-ghost w-full py-4"><Undo2 size={18} />{t("returned")}</button>
      )}
    </div>
  );
}
