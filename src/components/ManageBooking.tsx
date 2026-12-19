"use client";
import { useActionState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { lookupBooking, type LookupState } from "@/app/[locale]/(site)/reserva/actions";
import { formatDateTime, formatKz } from "@/lib/format";
import { whatsappLink } from "@/lib/whatsapp";
import { StatusBadge } from "./StatusBadge";

export function ManageBooking({ initialRef }: { initialRef: string }) {
  const t = useTranslations();
  const locale = useLocale();
  const [state, action, pending] = useActionState<LookupState, FormData>(lookupBooking, { status: "idle" });

  return (
    <>
      <form action={action} className="card mt-6 grid gap-4 p-5 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <label>
          <span className="label">{t("manage.reference")}</span>
          <input name="reference" defaultValue={initialRef} className="field font-mono uppercase" placeholder={t("manage.referencePlaceholder")} required />
        </label>
        <label>
          <span className="label">{t("manage.phone")}</span>
          <input name="phone" type="tel" className="field" placeholder="9XX XXX XXX" required />
        </label>
        <button className="btn-primary" disabled={pending}>{t("manage.find")}</button>
      </form>

      {state.status === "not_found" && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{t("manage.notFound")}</p>}
      {state.status === "unavailable" && (
        <p role="alert" className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
          {t("manage.unavailable")}{" "}
          <a className="font-semibold underline" href={whatsappLink("Olá E.CHABANGO!")} target="_blank" rel="noreferrer">WhatsApp</a>
        </p>
      )}

      {state.status === "found" && (
        <div className="card mt-6 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="font-mono text-2xl font-black text-navy">{state.booking.reference}</p>
            <StatusBadge status={state.booking.status} />
          </div>
          <dl className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
            <Row label={t("manage.service")} value={t(`services.${state.booking.service}`)} />
            <Row label={t("manage.vehicle")} value={state.booking.vehicle_name ?? t("booking.anyVehicle")} />
            <Row
              label={t("manage.when")}
              value={`${formatDateTime(state.booking.start_at, locale)} → ${formatDateTime(state.booking.end_at, locale)}`}
            />
            <Row
              label={t("manage.estimate")}
              value={state.booking.estimated_total_kz != null ? formatKz(state.booking.estimated_total_kz, locale) : t("common.toConfirm")}
            />
            <Row
              label={t("manage.pickup")}
              value={`${t(`locations.${state.booking.pickup_location}`)}${state.booking.pickup_address ? ` — ${state.booking.pickup_address}` : ""}`}
            />
            <Row
              label={t("manage.return")}
              value={`${t(`locations.${state.booking.return_location}`)}${state.booking.return_address ? ` — ${state.booking.return_address}` : ""}`}
            />
          </dl>
          <a
            href={whatsappLink(t("manage.changeMessage", { reference: state.booking.reference }))}
            target="_blank"
            rel="noreferrer"
            className="btn-whatsapp mt-6"
          >
            {t("manage.changeRequest")}
          </a>
        </div>
      )}
    </>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-slate-500">{label}</dt>
      <dd className="font-medium text-ink">{value}</dd>
    </div>
  );
}
