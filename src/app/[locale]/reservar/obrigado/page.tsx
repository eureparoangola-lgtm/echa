import { getTranslations, setRequestLocale } from "next-intl/server";
import { CheckCircle2 } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { whatsappLink } from "@/lib/whatsapp";
import { getCustomer } from "@/lib/auth";
import { NotificationToggle } from "@/components/NotificationToggle";

export default async function ThanksPage({ params, searchParams }: PageProps<"/[locale]/reservar/obrigado">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const sp = await searchParams;
  const t = await getTranslations("confirmation");
  const me = await getCustomer();
  const raw = Array.isArray(sp.ref) ? sp.ref[0] : sp.ref;
  const ref = raw && /^ECH-[0-9A-Z]{6}$/.test(raw) ? raw : null;

  return (
    <section className="container-x max-w-2xl py-16 text-center">
      <CheckCircle2 className="mx-auto text-brand" size={64} />
      <h1 className="mt-4 text-3xl font-black text-navy">{t("title")}</h1>
      {ref && (
        <p className="mt-6 inline-block rounded-2xl bg-mist px-6 py-4 font-mono text-3xl font-black tracking-widest text-navy">{ref}</p>
      )}
      <p className="mt-3 text-sm text-slate-500">{t("keep")}</p>
      {me && (
        <div className="mt-8 text-left">
          <h2 className="mb-2 font-bold text-navy">{t("notifyTitle")}</h2>
          <NotificationToggle hint="customer" />
        </div>
      )}
      <div className="card mt-10 p-6 text-left">
        <h2 className="font-bold text-navy">{t("next")}</h2>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-slate-700">
          <li>{t("next1")}</li>
          <li>{t("next2")}</li>
          <li>{t("next3")}</li>
        </ol>
      </div>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href={{ pathname: "/reserva", query: ref ? { ref } : {} }} className="btn-primary">{t("manage")}</Link>
        <a
          href={whatsappLink(ref ? `Olá E.CHABANGO! Reserva ${ref}.` : "Olá E.CHABANGO!")}
          target="_blank"
          rel="noreferrer"
          className="btn-whatsapp"
        >
          {t("whatsapp")}
        </a>
      </div>
    </section>
  );
}
