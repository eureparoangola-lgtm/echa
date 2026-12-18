"use client";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { PhoneLogin } from "./PhoneLogin";

type ShowroomCar = { slug: string; name: string; image: string };

/**
 * First screen of the installed app: the fleet drives past on a road (the "showroom"),
 * and a bottom sheet signs the customer in or up with their phone.
 */
export function AppWelcome({ cars, authEnabled }: { cars: ShowroomCar[]; authEnabled: boolean }) {
  const t = useTranslations();
  const router = useRouter();
  const loop = [...cars, ...cars];

  return (
    <div className="fixed inset-0 z-[70] flex flex-col overflow-y-auto bg-navy text-white">
      <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-brand/40 blur-3xl" />
      <div className="pointer-events-none absolute -left-20 top-40 h-56 w-56 rounded-full bg-cyan/20 blur-3xl" />

      <div className="relative flex flex-col items-center pt-[calc(env(safe-area-inset-top)+1.5rem)]">
        <Image src="/brand/logo.webp" alt="E.CHABANGO Rent-a-Car" width={84} height={100} priority />
      </div>

      <div className="relative mt-4 h-40 shrink-0 overflow-hidden" aria-hidden>
        <div className="showroom-track flex h-32 w-max items-end gap-6 pl-6">
          {loop.map((c, i) => (
            <Image
              key={`${c.slug}-${i}`}
              src={c.image}
              alt=""
              width={220}
              height={130}
              className="h-28 w-auto object-contain drop-shadow-[0_14px_14px_rgba(0,0,0,0.45)]"
              priority={i < 3}
            />
          ))}
        </div>
        <div className="absolute inset-x-0 bottom-5 h-px bg-white/15" />
        <div className="road absolute inset-x-0 bottom-3 h-[3px] opacity-40" />
      </div>

      <h1 className="relative px-6 text-center text-3xl font-black leading-tight">{t("home.title")}</h1>

      <div className="relative mt-6 flex-1 rounded-t-[2rem] bg-white px-6 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] pt-6 text-ink shadow-[0_-12px_40px_rgba(0,0,0,0.25)]">
        <div className="mx-auto mb-5 h-1.5 w-12 rounded-full bg-slate-200" />
        <h2 className="text-xl font-black text-navy">{t("app.welcomeTitle")}</h2>
        <p className="mt-1 text-sm text-slate-600">{t("app.welcomeText")}</p>
        {authEnabled ? (
          <PhoneLogin compact onDone={() => router.replace("/")} />
        ) : (
          <Link href="/" className="btn-primary mt-5 w-full">{t("common.seeFleet")}</Link>
        )}
        <div className="mt-6 flex items-center justify-between text-sm">
          <Link href="/" className="font-semibold text-brand">{t("app.explore")}</Link>
          <Link href="/admin" className="text-slate-500">{t("app.staff")}</Link>
        </div>
      </div>
    </div>
  );
}
