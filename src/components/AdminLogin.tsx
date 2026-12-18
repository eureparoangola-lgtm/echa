"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { browserClient } from "@/lib/supabase/browser";

export function AdminLogin() {
  const t = useTranslations("admin");
  const router = useRouter();
  const [error, setError] = useState(false);
  const [pending, setPending] = useState(false);

  return (
    <form
      className="card mx-auto mt-8 max-w-sm space-y-4 p-6"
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
  );
}
