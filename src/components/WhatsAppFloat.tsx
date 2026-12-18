import { useTranslations } from "next-intl";
import { MessageCircle } from "lucide-react";
import { whatsappLink } from "@/lib/whatsapp";

export function WhatsAppFloat() {
  const t = useTranslations("common");
  return (
    <a
      href={whatsappLink("Olá E.CHABANGO!")}
      target="_blank"
      rel="noreferrer"
      aria-label={t("whatsapp")}
      className="fixed bottom-5 right-5 z-50 app:hidden flex h-14 w-14 items-center justify-center rounded-full bg-[#25d366] text-white shadow-xl shadow-black/20 transition hover:scale-105"
    >
      <MessageCircle size={28} />
    </a>
  );
}
