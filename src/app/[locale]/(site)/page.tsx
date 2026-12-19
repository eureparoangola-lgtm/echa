import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Check, Globe2, Quote } from "lucide-react";
import { SERVICE_ICONS } from "@/components/serviceIcons";
import { Link } from "@/i18n/navigation";
import { getFleet } from "@/lib/fleet";
import { VehicleCard } from "@/components/VehicleCard";
import { QuickBook } from "@/components/QuickBook";
import { BUSINESS } from "@/lib/business";
import { SERVICES } from "@/lib/types";


export default async function Home({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  const fleet = await getFleet();
  const featured = fleet.filter((v) => v.featured).slice(0, 3);
  const hero = featured[0] ?? fleet[0];

  return (
    <>
      <section className="relative overflow-hidden bg-navy text-white">
        <div className="pointer-events-none absolute -right-40 -top-40 h-[32rem] w-[32rem] rounded-full bg-brand/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-40 -left-20 h-80 w-80 rounded-full bg-cyan/20 blur-3xl" />
        <div className="container-x relative grid items-center gap-10 py-14 lg:grid-cols-2 lg:py-20 app:gap-2 app:pb-2 app:pt-6">
          <div>
            <p className="text-sm font-semibold uppercase tracking-widest text-cyan">{t("home.eyebrow")}</p>
            <h1 className="mt-3 text-4xl font-black leading-tight sm:text-5xl app:text-3xl">{t("home.title")}</h1>
            <p className="mt-4 max-w-xl text-lg text-white/80 app:hidden">{t("home.subtitle")}</p>
            <div className="mt-8 flex flex-wrap gap-3 app:hidden">
              <Link href="/reservar" className="btn-primary">{t("common.bookNow")}</Link>
              <Link href="/frota" className="btn-ghost">{t("common.seeFleet")}</Link>
            </div>
          </div>
          {hero && (
            <Image
              src={hero.image}
              alt={hero.name}
              width={900}
              height={560}
              priority
              className="mx-auto w-full max-w-xl object-contain drop-shadow-[0_30px_40px_rgba(0,0,0,0.45)] app:max-w-[16rem]"
            />
          )}
        </div>
        <div className="container-x relative pb-10">
          <QuickBook />
        </div>
      </section>

      <section className="border-b border-slate-100 bg-white app:hidden">
        <dl className="container-x grid grid-cols-2 gap-6 py-8 text-center sm:grid-cols-4">
          {[
            [String(BUSINESS.founded), t("home.statsYear")],
            [BUSINESS.fleetSize, t("home.statsFleet")],
            [BUSINESS.customers, t("home.statsCustomers")],
            ["24/7", t("home.statsSupport")],
          ].map(([value, label]) => (
            <div key={label}>
              <dt className="sr-only">{label}</dt>
              <dd className="text-3xl font-black text-brand">{value}</dd>
              <dd className="text-sm text-slate-600">{label}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="container-x py-16 app:py-8">
        <h2 className="text-3xl font-black text-navy">{t("home.servicesTitle")}</h2>
        <p className="mt-2 text-slate-600">{t("home.servicesSubtitle")}</p>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5 app:mt-4 app:grid-cols-2 app:gap-3">
          {SERVICES.map((s) => {
            const Icon = SERVICE_ICONS[s];
            return (
              <Link
                key={s}
                href={{ pathname: "/reservar", query: { service: s } }}
                className="card group p-5 transition hover:border-brand hover:shadow-md app:p-4 app:active:scale-[0.98]"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand/10 text-brand group-hover:bg-brand group-hover:text-white">
                  <Icon size={22} />
                </span>
                <h3 className="mt-4 font-bold text-navy">{t(`services.${s}`)}</h3>
                <p className="mt-1 text-sm text-slate-600 app:hidden">{t(`serviceDescriptions.${s}`)}</p>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="bg-mist py-16">
        <div className="container-x">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-3xl font-black text-navy">{t("home.featuredTitle")}</h2>
              <p className="mt-2 text-slate-600">{t("home.featuredSubtitle")}</p>
            </div>
            <Link href="/frota" className="btn-outline">{t("common.seeFleet")}</Link>
          </div>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((v) => (
              <VehicleCard key={v.slug} vehicle={v} />
            ))}
          </div>
        </div>
      </section>

      <section className="container-x grid gap-12 py-16 lg:grid-cols-2">
        <div>
          <h2 className="text-3xl font-black text-navy">{t("home.howTitle")}</h2>
          <ol className="mt-8 space-y-6">
            {[1, 2, 3].map((n) => (
              <li key={n} className="flex gap-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-navy font-bold text-white">{n}</span>
                <div>
                  <h3 className="font-bold text-navy">{t(`home.how${n}Title`)}</h3>
                  <p className="text-slate-600">{t(`home.how${n}Text`)}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
        <div>
          <h2 className="text-3xl font-black text-navy">{t("home.whyTitle")}</h2>
          <ul className="mt-8 space-y-4">
            {[1, 2, 3, 4].map((n) => (
              <li key={n} className="flex gap-3">
                <Check className="mt-0.5 shrink-0 text-brand" size={20} />
                <span className="text-slate-700">{t(`home.why${n}`)}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="container-x pb-16">
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-3xl bg-gradient-to-br from-brand to-cyan p-8 text-white">
            <Globe2 size={32} />
            <h2 className="mt-4 text-2xl font-black">{t("home.diasporaTitle")}</h2>
            <p className="mt-2 text-white/90">{t("home.diasporaText")}</p>
            <Link href={{ pathname: "/reservar", query: { service: "transfer" } }} className="btn mt-6 bg-white text-brand hover:bg-white/90">
              {t("home.diasporaCta")}
            </Link>
          </div>
          <figure className="card flex flex-col justify-between p-8">
            <Quote className="text-cyan" size={32} />
            <blockquote className="mt-4 text-lg text-slate-700">“{t("home.testimonialQuote")}”</blockquote>
            <figcaption className="mt-6">
              <p className="font-bold text-navy">{t("home.testimonialAuthor")}</p>
              <p className="text-sm text-slate-500">{t("home.testimonialRole")}</p>
            </figcaption>
          </figure>
        </div>
      </section>
    </>
  );
}
