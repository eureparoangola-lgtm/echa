import Image from "next/image";
import { useTranslations } from "next-intl";
import { BUSINESS } from "@/lib/business";

/**
 * Launch screen of the app: the logo, the tagline, a flagship SUV revealed by its headlights,
 * and a loading bar while the fleet and session load in the background (see AppShell).
 * Plain CSS (globals.css), so it shows before the app is interactive. Once per launch.
 */
export function AppSplash() {
  const t = useTranslations();
  return (
    <div
      className="app-splash fixed inset-0 z-[100] flex-col items-center bg-night px-8 pt-[calc(env(safe-area-inset-top)+12vh)] pb-[calc(env(safe-area-inset-bottom)+2rem)] text-white"
      role="status"
      aria-label={t("app.loading")}
    >
      <Image
        src="/brand/logo.webp"
        alt="E.CHABANGO Rent-a-Car"
        width={120}
        height={143}
        priority
        style={{ animation: "logo-in 0.7s cubic-bezier(.2,.8,.2,1) both" }}
      />
      <p className="mt-5 text-base font-semibold text-white/85" style={{ animation: "fade-up 0.5s ease-out 0.4s both" }}>
        {t("home.title")}
      </p>

      <div className="relative mt-auto w-full max-w-sm">
        {/* Headlight beams on the road, then the car appears out of the dark. */}
        <div
          className="pointer-events-none absolute inset-x-0 -bottom-6 mx-auto h-40 w-[120%] -translate-x-[8%] rounded-[50%] bg-[radial-gradient(ellipse_at_center,rgba(0,157,255,0.35),transparent_65%)] blur-md"
          style={{ animation: "glow-on 1.4s ease-out 0.3s both" }}
        />
        <Image
          src="/fleet/nissan-patrol-2025-preto.webp"
          alt=""
          width={600}
          height={360}
          priority
          className="relative w-full object-contain drop-shadow-[0_30px_30px_rgba(0,0,0,0.6)]"
          style={{ animation: "headlights 1.5s cubic-bezier(.3,.7,.2,1) 0.2s both" }}
        />
      </div>

      <div className="mt-10 w-full max-w-xs text-center">
        <p className="text-sm text-white/70">{t("app.splashLoading")}</p>
        <div className="mt-3 h-1 overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full origin-left rounded-full bg-gradient-to-r from-brand to-cyan shadow-[0_0_12px_rgba(0,157,255,0.8)]"
            style={{ animation: "load-bar 1.9s cubic-bezier(.4,.1,.2,1) both" }}
          />
        </div>
      </div>
      <p className="mt-8 text-xs font-semibold tracking-wider text-cyan/80">
        {t("app.since", { year: BUSINESS.founded })}
      </p>
    </div>
  );
}
