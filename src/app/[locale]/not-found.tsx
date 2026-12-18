import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

export default function NotFound() {
  const t = useTranslations("nav");
  return (
    <section className="container-x py-24 text-center">
      <p className="text-6xl font-black text-navy">404</p>
      <Link href="/" className="btn-primary mt-8">
        {t("home")}
      </Link>
    </section>
  );
}
