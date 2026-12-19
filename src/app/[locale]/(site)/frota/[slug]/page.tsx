import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Check, ChevronLeft, Users, Briefcase, Cog, Snowflake } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { getVehicle } from "@/lib/fleet";
import { formatKz } from "@/lib/format";
import { whatsappLink } from "@/lib/whatsapp";

export async function generateMetadata({ params }: PageProps<"/[locale]/frota/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const v = await getVehicle(slug);
  return v ? { title: v.name, openGraph: { images: [v.image] } } : {};
}

export default async function VehiclePage({ params }: PageProps<"/[locale]/frota/[slug]">) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  const v = await getVehicle(slug);
  if (!v) notFound();

  const included = [t("common.freeCancellation"), t("common.freeDelivery"), t("common.assistance"), t("common.aircon")];

  return (
    <section className="container-x py-8">
      <Link href="/frota" className="inline-flex items-center gap-1 text-sm text-slate-600 hover:text-brand">
        <ChevronLeft size={16} /> {t("nav.fleet")}
      </Link>
      <div className="mt-4 grid gap-10 lg:grid-cols-[1.4fr_1fr]">
        <div className="rounded-3xl bg-gradient-to-b from-mist to-white p-6">
          <Image src={v.image} alt={v.name} width={1000} height={620} priority className="w-full object-contain" />
        </div>
        <div>
          <span className="rounded-full bg-navy px-3 py-1 text-xs font-semibold text-white">{t(`categories.${v.category}`)}</span>
          <h1 className="mt-3 text-3xl font-black text-navy">{v.name}</h1>
          <ul className="mt-4 grid grid-cols-2 gap-3 text-sm text-slate-700">
            <li className="flex items-center gap-2"><Users size={18} className="text-brand" />{t("common.seats", { count: v.seats })}</li>
            <li className="flex items-center gap-2"><Briefcase size={18} className="text-brand" />{t("common.bags", { count: v.bags })}</li>
            <li className="flex items-center gap-2"><Cog size={18} className="text-brand" />{t(`common.${v.transmission}`)}</li>
            <li className="flex items-center gap-2"><Snowflake size={18} className="text-brand" />{t("common.aircon")}</li>
          </ul>

          <div className="card mt-6 p-5">
            {v.pricePerDay == null ? (
              <p className="text-2xl font-black text-navy">{t("common.onRequest")}</p>
            ) : (
              <>
                {v.listPricePerDay != null && v.listPricePerDay > v.pricePerDay && (
                  <p className="text-sm text-slate-400">
                    <span className="line-through">{formatKz(v.listPricePerDay, locale)}</span>{" "}
                    <span className="ml-1 rounded bg-cyan/10 px-1.5 py-0.5 font-semibold text-brand no-underline">
                      {t("common.save", { amount: formatKz(v.listPricePerDay - v.pricePerDay, locale) })}
                    </span>
                  </p>
                )}
                <p className="text-3xl font-black text-navy">
                  {formatKz(v.pricePerDay, locale)}
                  <span className="text-base font-medium text-slate-500"> / {t("common.perDay")}</span>
                </p>
              </>
            )}
            <p className="mt-1 text-sm text-slate-600">{v.selfDrive ? t("common.selfDriveOk") : t("common.withDriverOnly")}</p>
            <div className="mt-5 flex flex-wrap gap-2">
              <Link href={{ pathname: "/reservar", query: { vehicle: v.slug } }} className="btn-primary flex-1">
                {v.pricePerDay == null ? t("vehicle.askQuote") : t("vehicle.bookThis")}
              </Link>
              <a
                href={whatsappLink(t("vehicle.whatsappInterest", { name: v.name }))}
                target="_blank"
                rel="noreferrer"
                className="btn-whatsapp"
              >
                WhatsApp
              </a>
            </div>
          </div>

          <h2 className="mt-6 font-bold text-navy">{t("vehicle.included")}</h2>
          <ul className="mt-2 space-y-1.5 text-sm text-slate-700">
            {included.map((i) => (
              <li key={i} className="flex gap-2"><Check size={18} className="text-brand" />{i}</li>
            ))}
          </ul>

          {v.selfDrive && (
            <>
              <h2 className="mt-6 font-bold text-navy">{t("vehicle.requirementsTitle")}</h2>
              <ul className="mt-2 space-y-1.5 text-sm text-slate-700">
                {[1, 2, 3].map((n) => (
                  <li key={n} className="flex gap-2"><Check size={18} className="text-brand" />{t(`vehicle.requirement${n}`)}</li>
                ))}
              </ul>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
