import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Phone, Mail, MapPin, Clock } from "lucide-react";
import { BUSINESS } from "@/lib/business";
import { whatsappLink } from "@/lib/whatsapp";

export async function generateMetadata({ params }: PageProps<"/[locale]/contactos">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "contacts" });
  return { title: t("title") };
}

export default async function ContactsPage({ params }: PageProps<"/[locale]/contactos">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  const items = [
    { Icon: Phone, label: t("contacts.phone"), value: BUSINESS.phone, href: `tel:${BUSINESS.phone.replace(/\s/g, "")}` },
    { Icon: Mail, label: t("contacts.email"), value: BUSINESS.email, href: `mailto:${BUSINESS.email}` },
    { Icon: MapPin, label: t("contacts.address"), value: BUSINESS.address, href: BUSINESS.mapsUrl },
    { Icon: Clock, label: t("contacts.hours"), value: BUSINESS.officeHours[locale === "en" ? "en" : "pt"], href: null },
  ];
  return (
    <section className="container-x max-w-3xl py-12">
      <h1 className="text-4xl font-black text-navy">{t("contacts.title")}</h1>
      <p className="mt-2 text-slate-600">{t("contacts.support")}</p>
      <ul className="mt-8 grid gap-4 sm:grid-cols-2">
        {items.map(({ Icon, label, value, href }) => (
          <li key={label} className="card flex gap-4 p-5">
            <Icon className="mt-0.5 shrink-0 text-brand" />
            <div className="min-w-0">
              <p className="text-sm text-slate-500">{label}</p>
              {href ? (
                <a href={href} className="break-words font-semibold text-navy hover:text-brand" target={href.startsWith("http") ? "_blank" : undefined} rel="noreferrer">
                  {value}
                </a>
              ) : (
                <p className="font-semibold text-navy">{value}</p>
              )}
            </div>
          </li>
        ))}
      </ul>
      <div className="mt-8 flex flex-wrap gap-3">
        <a href={whatsappLink("Olá E.CHABANGO!")} target="_blank" rel="noreferrer" className="btn-whatsapp">{t("common.whatsapp")}</a>
        <a href={`tel:${BUSINESS.phone.replace(/\s/g, "")}`} className="btn-outline">{t("common.call")}</a>
        <a href={BUSINESS.mapsUrl} target="_blank" rel="noreferrer" className="btn-outline">{t("contacts.map")}</a>
      </div>
    </section>
  );
}
