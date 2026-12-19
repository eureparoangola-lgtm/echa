"use client";
import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { Heart } from "lucide-react";
import { useRouter } from "@/i18n/navigation";
import { toggleFavorite } from "@/lib/actions/account";

/** Heart on the vehicle screen. Signed-out visitors are sent to sign in. */
export function FavoriteButton({ slug, initial, signedIn }: { slug: string; initial: boolean; signedIn: boolean }) {
  const t = useTranslations("app");
  const router = useRouter();
  const [on, setOn] = useState(initial);
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={t("favorite")}
      disabled={pending}
      onClick={() => {
        if (!signedIn) return router.push("/app/perfil");
        setOn(!on);
        start(async () => {
          const r = await toggleFavorite(slug);
          if (r.ok) setOn(r.favorite);
          else setOn(on);
        });
      }}
      className="flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-night/60 backdrop-blur"
    >
      <Heart size={20} className={on ? "fill-red-500 text-red-500" : "text-white"} />
    </button>
  );
}
