"use client";
import { useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { ArrowLeft, Briefcase, Car, Check, Gem, MountainSnow, ScanFace } from "lucide-react";
import { Link, useRouter } from "@/i18n/navigation";
import { TRIP_MODES, type TripMode } from "@/lib/types";
import { saveTripMode } from "@/lib/actions/account";
import { PhoneLogin } from "../PhoneLogin";
import { setModeCookie } from "./modeCookie";

const MODE_ICONS = { leisure: Car, executive: Briefcase, events: Gem, tourism: MountainSnow } as const;

/**
 * First screens of the app: pick how you travel (it shapes the home screen and the booking
 * defaults), then sign in or sign up with your phone.
 */
export function Onboarding({ authEnabled, initialMode }: { authEnabled: boolean; initialMode: TripMode | null }) {
  const t = useTranslations("app");
  const router = useRouter();
  const [step, setStep] = useState<"mode" | "login">("mode");
  const [mode, setMode] = useState<TripMode>(initialMode ?? "leisure");
  const [idInfo, setIdInfo] = useState(false);

  const next = () => {
    setModeCookie(mode);
    if (authEnabled) setStep("login");
    else router.replace("/app/inicio");
  };
  const done = async () => {
    await saveTripMode(mode).catch(() => undefined);
    router.replace("/app/inicio");
  };

  return (
    <div className="relative flex min-h-dvh flex-col px-6 pt-[calc(env(safe-area-inset-top)+2rem)] pb-[calc(env(safe-area-inset-bottom)+1.5rem)]">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-[radial-gradient(ellipse_at_top,rgba(0,91,255,0.35),transparent_70%)]" />
      <div className="relative flex flex-col items-center">
        {step === "login" && (
          <button
            type="button"
            onClick={() => setStep("mode")}
            aria-label={t("back")}
            className="absolute left-0 top-0 flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/5"
          >
            <ArrowLeft size={18} />
          </button>
        )}
        <Image src="/brand/logo.webp" alt="E.CHABANGO Rent-a-Car" width={92} height={110} priority />
        <div className="mt-5 flex gap-2" aria-hidden>
          {(["mode", "login"] as const).map((s) => (
            <span key={s} className={`h-2 rounded-full transition-all ${step === s ? "w-6 bg-cyan" : "w-2 bg-white/20"}`} />
          ))}
        </div>
      </div>

      {step === "mode" ? (
        <>
          <h1 className="relative mt-6 text-center text-3xl font-black">{t("onboarding.title")}</h1>
          <p className="mt-2 text-center text-white/65">{t("onboarding.subtitle")}</p>
          <div className="mt-6 space-y-3" role="radiogroup" aria-label={t("onboarding.title")}>
            {TRIP_MODES.map((m) => {
              const Icon = MODE_ICONS[m];
              const on = m === mode;
              return (
                <button
                  key={m}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => setMode(m)}
                  className={`flex w-full items-center gap-4 rounded-3xl border p-4 text-left transition active:scale-[0.99] ${
                    on ? "border-cyan bg-gradient-to-r from-brand/30 to-cyan/10 shadow-lg shadow-brand/20" : "border-white/10 bg-white/[0.045]"
                  }`}
                >
                  <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${on ? "bg-brand text-white" : "bg-white/5 text-cyan"}`}>
                    <Icon size={24} />
                  </span>
                  <span className="flex-1">
                    <span className="block font-bold">{t(`modes.${m}.title`)}</span>
                    <span className="block text-sm text-white/60">{t(`modes.${m}.text`)}</span>
                  </span>
                  <span className={`flex h-7 w-7 items-center justify-center rounded-full ${on ? "bg-cyan text-night" : "border border-white/20"}`}>
                    {on && <Check size={16} strokeWidth={3} />}
                  </span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setIdInfo((v) => !v)}
            aria-expanded={idInfo}
            className="mx-auto mt-5 flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-sm text-white/80"
          >
            <ScanFace size={18} className="text-cyan" /> {t("onboarding.idChip")}
          </button>
          {idInfo && <p className="mt-2 text-center text-sm text-white/60">{t("onboarding.idInfo")}</p>}

          <div className="mt-auto pt-6">
            <button type="button" onClick={next} className="a-btn w-full py-4 text-base">
              {t("onboarding.continue")}
            </button>
            {authEnabled && (
              <button type="button" onClick={() => setStep("login")} className="mt-4 w-full text-center text-sm font-semibold text-cyan">
                {t("onboarding.haveAccount")}
              </button>
            )}
          </div>
        </>
      ) : (
        <>
          <h1 className="relative mt-6 text-center text-3xl font-black">{t("welcomeTitle")}</h1>
          <p className="mt-2 text-center text-white/65">{t("welcomeText")}</p>
          <div className="mt-6 rounded-3xl bg-white p-5 text-ink shadow-2xl shadow-black/40">
            <PhoneLogin compact onDone={done} />
          </div>
          <div className="mt-auto flex items-center justify-between pt-6 text-sm">
            <Link href="/app/inicio" className="font-semibold text-cyan">{t("explore")}</Link>
            <Link href="/admin" className="text-white/50">{t("staff")}</Link>
          </div>
        </>
      )}
    </div>
  );
}
