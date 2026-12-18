import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getFleet } from "@/lib/fleet";
import { driverFeePerDay } from "@/lib/business";
import { serviceRoleConfigured } from "@/lib/supabase/config";
import { getCustomer } from "@/lib/auth";
import { SERVICES, type Service } from "@/lib/types";
import { BookingForm } from "@/components/BookingForm";

export async function generateMetadata({ params }: PageProps<"/[locale]/reservar">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "booking" });
  return { title: t("title") };
}

const live = () => serviceRoleConfigured();
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function BookPage({ params, searchParams }: PageProps<"/[locale]/reservar">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const sp = await searchParams;
  const t = await getTranslations("booking");
  const fleet = await getFleet();
  const me = live() ? await getCustomer() : null;

  const vehicle = fleet.find((v) => v.slug === one(sp.vehicle))?.slug ?? "";
  const requested = one(sp.service);
  const service: Service = SERVICES.includes(requested as Service) ? (requested as Service) : "self_drive";
  const start = one(sp.start);
  const end = one(sp.end);

  return (
    <>
      <section className="bg-navy py-10 text-white app:py-5">
        <div className="container-x">
          <h1 className="text-4xl font-black app:text-2xl">{t("title")}</h1>
          <p className="mt-2 max-w-2xl text-white/80 app:text-sm">{t("subtitle")}</p>
        </div>
      </section>
      <section className="container-x py-8">
        <BookingForm
          fleet={fleet}
          driverFeePerDay={driverFeePerDay()}
          live={live()}
          customer={me ? { name: me.fullName ?? "", phone: me.phone ?? "" } : null}
          initial={{ service, vehicle, start, end }}
        />
      </section>
    </>
  );
}
