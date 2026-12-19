"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { browserClient } from "@/lib/supabase/browser";
import { PhoneLogin } from "./PhoneLogin";

/** Staff sign in with their phone (code by WhatsApp or SMS), or with an email and password made in Supabase. */
export function AdminLogin() {
  const t = useTranslations("admin");
  const router = useRouter();
  const [mode, setMode] = useState<"phone" | "email">("phone");
  const [error, setError] = useState(false);
  const [pending, setPending] = useState(false);

  return (
    <div className="card mx-auto mt-8 max-w-sm p-6">
      <div className="mb-2 grid grid-cols-2 gap-1 rounded-xl bg-mist p-1 text-sm font-semibold">
        {(["phone", "email"] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            className={`rounded-lg py-2 ${mode === m ? "bg-white text-navy shadow-sm" : "text-slate-500"}`}
          >
            {t(m === "phone" ? "withPhone" : "withEmail")}
          </button>
        ))}
      </div>
      {mode === "phone" ? (
        <PhoneLogin compact />
      ) : (
        <form
          className="mt-4 space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            setPending(true);
            setError(false);
            const fd = new FormData(e.currentTarget);
            const { error } = await browserClient().auth.signInWithPassword({
              email: String(fd.get("email")),
              password: String(fd.get("password")),
            });
            setPending(false);
            if (error) setError(true);
            else router.refresh();
          }}
        >
          <label className="block">
            <span className="label">{t("email")}</span>
            <input name="email" type="email" autoComplete="username" className="field" required />
          </label>
          <label className="block">
            <span className="label">{t("password")}</span>
            <input name="password" type="password" autoComplete="current-password" className="field" required />
          </label>
          {error && <p role="alert" className="text-sm text-red-600">{t("loginError")}</p>}
          <button className="btn-primary w-full" disabled={pending}>{t("login")}</button>
        </form>
      )}
    </div>
  );
}
