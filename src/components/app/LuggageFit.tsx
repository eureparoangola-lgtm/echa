import { useTranslations } from "next-intl";
import { Luggage } from "lucide-react";

/** Visual luggage calculator: one suitcase per standard bag the boot takes. */
export function LuggageFit({ bags, small = false }: { bags: number; small?: boolean }) {
  const t = useTranslations("app");
  const shown = Math.min(bags, 10);
  return (
    <span className="inline-flex flex-col items-center gap-1" aria-label={t("luggageFit", { count: bags })}>
      <span className="flex flex-wrap justify-center gap-0.5" aria-hidden>
        {Array.from({ length: shown }, (_, i) => (
          <Luggage key={i} size={small ? 12 : 22} className="text-cyan" />
        ))}
      </span>
      {!small && <span className="text-xs text-white/60">{t("luggageFit", { count: bags })}</span>}
      {small && <span>{bags}</span>}
    </span>
  );
}
