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
type Channel = "whatsapp" | "sms";

/** Where codes go first. WhatsApp needs Twilio or Twilio Verify in Supabase; set NEXT_PUBLIC_OTP_CHANNEL=sms to go back to SMS. */
const PRIMARY: Channel = process.env.NEXT_PUBLIC_OTP_CHANNEL === "sms" ? "sms" : "whatsapp";
const codeIn = (text: string) => text.match(new RegExp(`\\b\\d{${CODE_LENGTH}}\\b`))?.[0] ?? null;

/**
 * Phone sign-in / sign-up in three short steps: number, code, name (first time only).
 * The code goes by WhatsApp first, with SMS one tap away (and used automatically if WhatsApp
 * cannot be sent). WhatsApp codes are copied in WhatsApp and pasted back: by the paste button,
 * or by themselves on return when the browser already allows reading the clipboard.
 * SMS codes are read automatically on Android Chrome (WebOTP API) when the SMS ends with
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
  const [channel, setChannel] = useState<Channel>(PRIMARY);
  const [canPaste, setCanPaste] = useState(false);
  const verifying = useRef(false);
  const codeRef = useRef<HTMLInputElement>(null);

  useEffect(() => setCanPaste(typeof navigator.clipboard?.readText === "function"), []);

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
    async (target: string, via: Channel) => {
      setBusy(true);
      setError(null);
      const auth = browserClient().auth;
      let { error } = await auth.signInWithOtp({ phone: target, options: { channel: via } });
      if (error && via === "whatsapp") {
        // WhatsApp not set up in Supabase (or refused): fall back to SMS so sign-in still works.
        console.error("signInWithOtp (whatsapp):", error.message);
        via = "sms";
        ({ error } = await auth.signInWithOtp({ phone: target, options: { channel: via } }));
      }
      setBusy(false);
      if (error) {
        console.error("signInWithOtp:", error.message);
        setError(t("errors.send"));
        return false;
      }
      setChannel(via);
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
    if (step !== "code" || channel !== "sms" || typeof window === "undefined" || !("OTPCredential" in window)) return;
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
  }, [step, channel, verify]);

  const applyCode = useCallback(
    (text: string) => {
      const found = codeIn(text);
      if (!found) return false;
      setCode(found);
      void verify(found);
      return true;
    },
    [verify],
  );

  // WhatsApp: when the customer comes back after "Copiar código", take the code from the clipboard,
  // but only where the browser already allows it without asking (otherwise the paste button does it).
  useEffect(() => {
    if (step !== "code" || channel !== "whatsapp" || !navigator.clipboard?.readText) return;
    const onBack = async () => {
      if (document.visibilityState !== "visible" || verifying.current) return;
      try {
        const perm = await navigator.permissions?.query({ name: "clipboard-read" as PermissionName });
        if (perm?.state !== "granted") return;
        applyCode(await navigator.clipboard.readText());
      } catch {
        // Not supported here: the paste button and the keyboard still work.
      }
    };
    document.addEventListener("visibilitychange", onBack);
    window.addEventListener("focus", onBack);
    return () => {
      document.removeEventListener("visibilitychange", onBack);
      window.removeEventListener("focus", onBack);
    };
  }, [step, channel, applyCode]);

  const pasteCode = async () => {
    try {
      if (!applyCode(await navigator.clipboard.readText())) setError(t("errors.paste"));
    } catch {
      setError(t("errors.paste"));
      codeRef.current?.focus();
    }
  };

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
    if (await sendCode(normalized, PRIMARY)) setStep("code");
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
            {busy ? t("sending") : t(PRIMARY === "whatsapp" ? "sendCodeWhatsapp" : "sendCode")}
          </button>
        </StepBox>
      )}

      {step === "code" && (
        <StepBox
          onSubmit={() => {
            if (code.length === CODE_LENGTH) void verify(code);
          }}
        >
          <p className="text-sm text-slate-700">{t(channel === "whatsapp" ? "codeSentWhatsapp" : "codeSent", { phone })}</p>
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
          <p id="otp-hint" className="text-xs text-slate-500">{t(channel === "whatsapp" ? "codeHintWhatsapp" : "codeHint")}</p>
          {channel === "whatsapp" && canPaste && (
            <button type="button" className="btn-outline w-full py-2" disabled={busy} onClick={pasteCode}>
              {t("paste")}
            </button>
          )}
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
              onClick={() => void sendCode(phone, channel)}
            >
              {wait > 0 ? t("resendIn", { seconds: wait }) : t("resend")}
            </button>
          </div>
          {PRIMARY === "whatsapp" && (
          <button
            type="button"
            className="w-full text-center text-sm font-semibold text-brand disabled:text-slate-400"
            disabled={busy}
            onClick={() => void sendCode(phone, channel === "whatsapp" ? "sms" : "whatsapp")}
          >
            {t(channel === "whatsapp" ? "useSms" : "useWhatsapp")}
          </button>
          )}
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
