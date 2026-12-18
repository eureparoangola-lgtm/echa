import Image from "next/image";
import { useTranslations } from "next-intl";
import { CarSilhouette } from "./CarSilhouette";

/**
 * Launch screen of the installed app: the logo appears, a car drives in along a road and
 * turns its headlights on. Plain CSS (see globals.css), so it shows before the app is interactive.
 * Hidden in the browser and after the first screen of each launch.
 */
export function AppSplash() {
  const t = useTranslations();
  return (
    <div
      className="app-splash fixed inset-0 z-[100] flex-col items-center justify-center bg-navy text-white"
      role="status"
      aria-label={t("app.loading")}
    >
      <div className="pointer-events-none absolute left-1/2 top-1/3 h-80 w-80 -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand/30 blur-3xl" />
      <Image
        src="/brand/logo.webp"
        alt="E.CHABANGO Rent-a-Car"
        width={150}
        height={180}
        priority
        className="relative"
        style={{ animation: "logo-in 0.7s cubic-bezier(.2,.8,.2,1) both" }}
      />
      <div className="relative mt-10 h-14 w-64 overflow-hidden">
        <div className="road absolute inset-x-0 bottom-2 h-[3px] opacity-60" />
        <div className="absolute inset-x-0 bottom-0 h-px bg-white/20" />
        <div
          className="absolute bottom-[9px] left-1/2 -ml-12 w-24"
          style={{ animation: "car-drive 1.3s cubic-bezier(.25,.8,.3,1) 0.35s both" }}
        >
          <div
            className="absolute -right-24 top-[11px] h-5 w-28 rounded-r-full bg-gradient-to-r from-amber-100/70 to-transparent blur-[2px]"
            style={{ animation: "beam-on 1.6s ease-out 0.35s both", clipPath: "polygon(0 35%, 100% 0, 100% 100%, 0 65%)" }}
          />
          <CarSilhouette className="relative w-24" />
        </div>
      </div>
      <p
        className="relative mt-6 text-sm font-semibold tracking-wide text-white/85"
        style={{ animation: "fade-up 0.5s ease-out 1.4s both" }}
      >
        {t("home.title")}
      </p>
    </div>
  );
}
