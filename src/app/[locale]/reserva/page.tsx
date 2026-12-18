import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ManageBooking } from "@/components/ManageBooking";

export async function generateMetadata({ params }: PageProps<"/[locale]/reserva">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "manage" });
  return { title: t("title") };
}

export default async function ManagePage({ params, searchParams }: PageProps<"/[locale]/reserva">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const sp = await searchParams;
  const t = await getTranslations("manage");
  const ref = typeof sp.ref === "string" ? sp.ref : "";
  return (
    <section className="container-x max-w-2xl py-12">
      <h1 className="text-3xl font-black text-navy">{t("title")}</h1>
      <p className="mt-2 text-slate-600">{t("subtitle")}</p>
      <ManageBooking initialRef={ref} />
    </section>
  );
}
