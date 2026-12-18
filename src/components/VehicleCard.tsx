import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { Users, Briefcase, Cog, UserRound } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { formatKz } from "@/lib/format";
import type { Vehicle } from "@/lib/types";

export function VehicleCard({ vehicle, priority = false }: { vehicle: Vehicle; priority?: boolean }) {
  const t = useTranslations();
  const locale = useLocale();
  const v = vehicle;
  return (
    <article className="card group flex flex-col overflow-hidden transition hover:-translate-y-0.5 hover:shadow-lg">
      <Link href={`/frota/${v.slug}`} className="relative block bg-gradient-to-b from-mist to-white px-4 pt-6">
        <span className="absolute left-4 top-4 rounded-full bg-navy px-2.5 py-1 text-xs font-semibold text-white">
          {t(`categories.${v.category}`)}
        </span>
        <Image
          src={v.image}
          alt={v.name}
          width={500}
          height={300}
          priority={priority}
          sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
          className="mx-auto h-44 w-full object-contain transition duration-500 group-hover:scale-105"
        />
      </Link>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-lg font-bold text-navy">
          <Link href={`/frota/${v.slug}`}>{v.name}</Link>
        </h3>
        <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
          <li className="flex items-center gap-1"><Users size={14} />{t("common.seats", { count: v.seats })}</li>
          <li className="flex items-center gap-1"><Briefcase size={14} />{t("common.bags", { count: v.bags })}</li>
          <li className="flex items-center gap-1"><Cog size={14} />{t(`common.${v.transmission}`)}</li>
          <li className="flex items-center gap-1"><UserRound size={14} />{v.selfDrive ? t("common.selfDriveOk") : t("common.withDriverOnly")}</li>
        </ul>
        <div className="mt-auto flex items-end justify-between pt-5">
          <div>
            {v.pricePerDay == null ? (
              <p className="text-lg font-extrabold text-navy">{t("common.onRequest")}</p>
            ) : (
              <>
                {v.listPricePerDay != null && v.listPricePerDay > v.pricePerDay && (
                  <p className="text-xs text-slate-400 line-through">{formatKz(v.listPricePerDay, locale)}</p>
                )}
                <p className="text-xl font-extrabold text-navy">
                  {formatKz(v.pricePerDay, locale)}
                  <span className="text-sm font-medium text-slate-500"> / {t("common.perDay")}</span>
                </p>
              </>
            )}
          </div>
          <Link href={{ pathname: "/reservar", query: { vehicle: v.slug } }} className="btn-primary px-4 py-2">
            {v.pricePerDay == null ? t("vehicle.askQuote") : t("nav.book")}
          </Link>
        </div>
      </div>
    </article>
  );
}
