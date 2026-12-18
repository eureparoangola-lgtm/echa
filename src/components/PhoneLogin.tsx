"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { browserClient } from "@/lib/supabase/browser";
import { normalizePhone } from "@/lib/format";
import { afterSignIn, saveName } from "@/lib/actions/account";

/** Groups a step's fields. Not a <form>: forms cannot be nested, and this component sits inside the booking form. */
function StepBox({ onSubmit, children }: { onSubmit: () => void; children: React.ReactNode }) {
  return (
    <div
      className="mt-4 space-y-3"
      onKeyDown={(e) => {
        if (e.key === "Enter" && (e.target as HTMLElement).tagName === "INPUT") {
          e.preventDefault();
          onSubmit();
        }
      }}
    >
      {children}
    </div>
  );
}

const CODE_LENGTH = Number(process.env.NEXT_PUBLIC_OTP_LENGTH) || 6;
const RESEND_SECONDS = 60;

type Step = "phone" | "code" | "name";

/**
 * Phone sign-in / sign-up in three short steps: number, SMS code, name (first time only).
 * The code is read automatically on Android Chrome (WebOTP API) when the SMS ends with
 * "@<site domain> #<code>", and offered above the keyboard on iPhone (autocomplete="one-time-code").
 * A complete code is submitted without pressing any button.
 */
export function PhoneLogin({ onDone, compact = false }: { onDone?: () => void; compact?: boolean }) {
  const t = useTranslations("auth");
  const locale = useLocale();
  const router = useRouter();
  const [step, setStep] = useState<Step>("phone");
  const [phoneInput, setPhoneInput] = useState("");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(0);
  const verifying = useRef(false);
  const codeRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (wait <= 0) return;
    const id = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(id);
  }, [wait]);

  const finish = useCallback(() => {
    onDone?.();
    router.refresh();
  }, [onDone, router]);

  const sendCode = useCallback(
    async (target: string) => {
      setBusy(true);
      setError(null);
      const { error } = await browserClient().auth.signInWithOtp({ phone: target, options: { channel: "sms" } });
      setBusy(false);
      if (error) {
        console.error("signInWithOtp:", error.message);
        setError(t("errors.send"));
        return false;
      }
      setWait(RESEND_SECONDS);
      return true;
    },
    [t],
  );

  const verify = useCallback(
    async (token: string) => {
      if (verifying.current) return;
      verifying.current = true;
      setBusy(true);
      setError(null);
      const { error } = await browserClient().auth.verifyOtp({ phone, token, type: "sms" });
      if (error) {
        verifying.current = false;
        setBusy(false);
        setCode("");
        setError(t("errors.code"));
        codeRef.current?.focus();
        return;
      }
      const { needsName } = await afterSignIn(locale);
      setBusy(false);
      verifying.current = false;
      if (needsName) setStep("name");
      else finish();
    },
    [phone, locale, t, finish],
  );

  // Android Chrome: read the SMS code automatically (WebOTP API).
  useEffect(() => {
    if (step !== "code" || typeof window === "undefined" || !("OTPCredential" in window)) return;
    const ac = new AbortController();
    (navigator.credentials.get as (o: object) => Promise<{ code?: string } | null>)({
      otp: { transport: ["sms"] },
      signal: ac.signal,
    })
      .then((otp) => {
        if (otp?.code) {
          setCode(otp.code);
          void verify(otp.code);
        }
      })
      .catch(() => {
        // Aborted, or the user dismissed the prompt: they can type the code.
      });
    return () => ac.abort();
  }, [step, verify]);

  useEffect(() => {
    if (step === "code") codeRef.current?.focus();
  }, [step]);

  const submitPhone = async () => {
    if (busy) return;
    const normalized = normalizePhone(phoneInput);
    if (!normalized) {
      setError(t("errors.phone"));
      return;
    }
    setPhone(normalized);
    if (await sendCode(normalized)) setStep("code");
  };

  const submitName = async () => {
    if (busy) return;
    setBusy(true);
    const { ok } = await saveName(name);
    setBusy(false);
    if (!ok) {
      setError(t("errors.name"));
      return;
    }
    finish();
  };

  return (
    <div className={compact ? "" : "card mx-auto max-w-md p-6"}>
      {!compact && (
        <>
          <h2 className="text-xl font-bold text-navy">{t("title")}</h2>
          <p className="mt-1 text-sm text-slate-600">{t("subtitle")}</p>
        </>
      )}

      {step === "phone" && (
        <StepBox onSubmit={submitPhone}>
          <label className="block">
            <span className="label">{t("phone")}</span>
            <div className="flex">
              <span className="inline-flex items-center whitespace-nowrap rounded-l-xl border border-r-0 border-slate-300 bg-mist px-3 text-sm text-slate-600">
                🇦🇴 +244
              </span>
              <input
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                className="field rounded-l-none"
                placeholder="9XX XXX XXX"
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                maxLength={20}
              />
            </div>
          </label>
          <button type="button" className="btn-primary w-full" disabled={busy} onClick={submitPhone}>
            {busy ? t("sending") : t("sendCode")}
          </button>
        </StepBox>
      )}

      {step === "code" && (
        <StepBox
          onSubmit={() => {
            if (code.length === CODE_LENGTH) void verify(code);
          }}
        >
          <p className="text-sm text-slate-700">{t("codeSent", { phone })}</p>
          <label className="block">
            <span className="label">{t("code")}</span>
            <input
              ref={codeRef}
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]*"
              maxLength={CODE_LENGTH}
              className="field text-center font-mono text-2xl tracking-[0.5em]"
              value={code}
              onChange={(e) => {
                const digits = e.target.value.replace(/\D/g, "").slice(0, CODE_LENGTH);
                setCode(digits);
                if (digits.length === CODE_LENGTH) void verify(digits);
              }}
              disabled={busy}
              aria-describedby="otp-hint"
            />
          </label>
          <p id="otp-hint" className="text-xs text-slate-500">{t("codeHint")}</p>
          {busy && <p className="text-sm text-brand">{t("verifying")}</p>}
          <div className="flex items-center justify-between text-sm">
            <button
              type="button"
              className="text-slate-600 underline"
              onClick={() => {
                setStep("phone");
                setCode("");
                setError(null);
              }}
            >
              {t("changeNumber")}
            </button>
            <button
              type="button"
              className="font-semibold text-brand disabled:text-slate-400"
              disabled={wait > 0 || busy}
              onClick={() => void sendCode(phone)}
            >
              {wait > 0 ? t("resendIn", { seconds: wait }) : t("resend")}
            </button>
          </div>
        </StepBox>
      )}

      {step === "name" && (
        <StepBox onSubmit={submitName}>
          <label className="block">
            <span className="label">{t("name")}</span>
            <input
              className="field"
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={120}
              autoFocus
            />
          </label>
          <button type="button" className="btn-primary w-full" disabled={busy} onClick={submitName}>
            {t("continue")}
          </button>
        </StepBox>
      )}

      {error && (
        <p role="alert" className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
