import Image from "next/image";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowLeft, Users, Cog, Snowflake, Briefcase, Mountain, ShieldCheck, Truck } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { getFleet } from "@/lib/fleet";
import { getCustomer } from "@/lib/auth";
import { getProfile } from "@/lib/profile";
import { getTripMode } from "@/lib/mode";
import { driverFeePerDay } from "@/lib/business";
import { MODE_CONFIG } from "@/lib/trip-modes";
import { roadGrade } from "@/lib/vehicle-profile";
import { whatsappLink } from "@/lib/whatsapp";
import { RentalCustomizer } from "@/components/app/RentalCustomizer";
import { FavoriteButton } from "@/components/app/FavoriteButton";
import { LuggageFit } from "@/components/app/LuggageFit";

export default async function AppVehicle({ params }: PageProps<"/[locale]/app/frota/[slug]">) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  const fleet = await getFleet();
  const v = fleet.find((x) => x.slug === slug);
  if (!v) notFound();
  const me = await getCustomer();
  const profile = await getProfile(me);
  const mode = (await getTripMode()) ?? profile.tripMode ?? "leisure";
  const cfg = MODE_CONFIG[mode];
  const grade = roadGrade(v);

  return (
    <div className="pb-24">
      <div className="relative overflow-hidden bg-gradient-to-b from-navy via-night to-night pt-[calc(env(safe-area-inset-top)+0.75rem)]">
        <div className="pointer-events-none absolute left-1/2 top-24 h-56 w-80 -translate-x-1/2 rounded-full bg-brand/35 blur-3xl" />
        <div className="relative flex items-center justify-between px-5">
          <Link href="/app/frota" aria-label={t("app.back")} className="flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-night/60 backdrop-blur">
            <ArrowLeft size={20} />
          </Link>
          <Image src="/brand/logo.webp" alt="E.CHABANGO" width={34} height={40} />
          <FavoriteButton slug={v.slug} initial={profile.favorites.includes(v.slug)} signedIn={me != null} />
        </div>
        <Image src={v.image} alt={v.name} width={1000} height={600} unoptimized priority className="relative mx-auto mt-2 h-60 w-full object-contain px-4 drop-shadow-[0_30px_30px_rgba(0,0,0,0.6)]" />
        <div className="relative mx-auto -mt-6 h-8 w-3/4 rounded-[50%] bg-black/50 blur-xl" />
      </div>

      <div className="px-5">
        <div className="flex items-start justify-between gap-3">
          <h1 className="text-3xl font-black leading-tight">{v.name}</h1>
          <span className="mt-1 shrink-0 rounded-full border border-cyan/40 bg-cyan/10 px-3 py-1 text-xs font-bold text-cyan">{t(`categories.${v.category}`)}</span>
        </div>
        <p className="mt-1 text-sm text-white/55">{t("common.freeDelivery")} · {t("common.assistance")}</p>

        <div className="no-scrollbar -mx-5 mt-4 flex gap-2 overflow-x-auto px-5">
          {[
            [Users, t("common.seats", { count: v.seats })],
            [Cog, t(`common.${v.transmission}`)],
            [Snowflake, t("common.aircon")],
            [Briefcase, t("common.bags", { count: v.bags })],
          ].map(([Icon, label]) => {
            const I = Icon as typeof Users;
            return (
              <span key={label as string} className="flex shrink-0 items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.045] px-4 py-2.5 text-sm">
                <I size={18} className="text-cyan" />{label as string}
              </span>
            );
          })}
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="a-card p-4">
            <p className="a-label">{t("app.vehicle.road")}</p>
            <p className="flex items-center gap-2 font-bold">
              {grade === "province" ? <Mountain size={18} className="text-cyan" /> : <Truck size={18} className="text-cyan" />}
              {t(`app.grade.${grade}`)}
            </p>
            <p className="mt-1 text-xs text-white/55">{t(`app.gradeText.${grade}`)}</p>
          </div>
          <div className="a-card p-4 text-center">
            <p className="a-label text-left">{t("app.vehicle.luggage")}</p>
            <LuggageFit bags={v.bags} />
          </div>
        </div>
        {grade === "city" && (
          <p className="mt-3 flex gap-2 rounded-2xl bg-amber-400/10 p-3 text-xs text-amber-200">
            <ShieldCheck size={16} className="shrink-0" /> {t("app.vehicle.cityWarning")}
          </p>
        )}

        <RentalCustomizer
          vehicle={v}
          driverFeePerDay={driverFeePerDay()}
          defaults={{ driver: cfg.service !== "self_drive", extras: cfg.extras }}
        />

        <a
          href={whatsappLink(t("app.vehicle.mediaRequest", { name: v.name }))}
          target="_blank"
          rel="noreferrer"
          className="a-btn-ghost mt-4 w-full text-sm"
        >
          {t("app.vehicle.askMedia")}
        </a>
      </div>
    </div>
  );
}
