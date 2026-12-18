"use server";
import { after } from "next/server";
import { getTranslations } from "next-intl/server";
import { getCustomer } from "@/lib/auth";
import { notifyStaffNewBooking } from "@/lib/push";
import { redirect } from "@/i18n/navigation";
import { validateBooking, type BookingErrorKey, type ValidBooking } from "@/lib/booking";
import { driverFeePerDay } from "@/lib/business";
import { getVehicle } from "@/lib/fleet";
import { formatDateTime, formatKz } from "@/lib/format";
import { estimate, newReference, type Estimate } from "@/lib/pricing";
import { serviceRoleConfigured } from "@/lib/supabase/config";
import { serviceClient } from "@/lib/supabase/server";
import type { Vehicle } from "@/lib/types";

export type BookingState =
  | { status: "idle" }
  | { status: "error"; error: BookingErrorKey }
  | { status: "demo"; whatsappText: string };

function readForm(fd: FormData) {
  const str = (k: string) => {
    const v = fd.get(k);
    return typeof v === "string" ? v : "";
  };
  return {
    service: str("service"),
    vehicle: str("vehicle"),
    start: str("start"),
    end: str("end"),
    pickupLocation: str("pickupLocation"),
    pickupAddress: str("pickupAddress"),
    sameReturn: fd.get("sameReturn") === "on",
    returnLocation: str("returnLocation") || undefined,
    returnAddress: str("returnAddress"),
    flightNumber: str("flightNumber"),
    extras: fd.getAll("extras").filter((x): x is string => typeof x === "string"),
    name: str("name"),
    phone: str("phone"),
    email: str("email"),
    company: str("company"),
    nif: str("nif"),
    notes: str("notes"),
    consent: fd.get("consent") === "on",
    locale: str("locale") === "en" ? "en" : "pt",
  };
}

async function summaryText(b: ValidBooking, vehicle: Vehicle | null, est: Estimate, reference?: string) {
  const t = await getTranslations({ locale: b.locale });
  const lines = [
    reference ? `${t("manage.reference")}: ${reference}` : null,
    `${t("manage.service")}: ${t(`services.${b.service}`)}`,
    `${t("manage.vehicle")}: ${vehicle ? vehicle.name : t("booking.anyVehicle")}`,
    `${t("manage.when")}: ${formatDateTime(b.start.toISOString(), b.locale)} → ${formatDateTime(b.end.toISOString(), b.locale)} (${t("booking.days", { count: est.days })})`,
    `${t("manage.pickup")}: ${t(`locations.${b.pickupLocation}`)}${b.pickupAddress ? ` — ${b.pickupAddress}` : ""}`,
    `${t("manage.return")}: ${t(`locations.${b.returnLocation}`)}${b.returnAddress ? ` — ${b.returnAddress}` : ""}`,
    b.flightNumber ? `${t("booking.flight")}: ${b.flightNumber}` : null,
    b.extras.length ? `${t("booking.extras")}: ${b.extras.map((e) => t(`extras.${e}`)).join(", ")}` : null,
    `${t("booking.name")}: ${b.name}`,
    `${t("booking.phone")}: ${b.phone}`,
    b.email ? `Email: ${b.email}` : null,
    b.company ? `${t("booking.company")}: ${b.company}${b.nif ? ` (NIF ${b.nif})` : ""}` : null,
    b.notes ? `${t("booking.notes")}: ${b.notes}` : null,
    `${t("booking.estimatedTotal")}: ${est.total != null ? formatKz(est.total, b.locale) : t("common.toConfirm")}`,
  ];
  return lines.filter(Boolean).join("\n");
}

export async function createBooking(_prev: BookingState, fd: FormData): Promise<BookingState> {
  // Honeypot: real people never fill this hidden field.
  if (fd.get("website")) return { status: "error", error: "generic" };

  // When the app is live, bookings need a signed-in customer with a verified phone number.
  const me = serviceRoleConfigured() ? await getCustomer() : null;
  if (serviceRoleConfigured() && !me?.phone) return { status: "error", error: "auth" };

  const form = readForm(fd);
  if (me?.phone) form.phone = me.phone;
  const result = validateBooking(form);
  if (!result.ok) return { status: "error", error: result.error };
  const b = result.value;

  const vehicle = b.vehicleSlug ? await getVehicle(b.vehicleSlug) : null;
  if (b.vehicleSlug && !vehicle) return { status: "error", error: "vehicle" };
  if (vehicle && b.service === "self_drive" && !vehicle.selfDrive) return { status: "error", error: "selfDrive" };

  const est = estimate({
    vehicle,
    service: b.service,
    start: b.start,
    end: b.end,
    driverFeePerDay: driverFeePerDay(),
  });

  if (!serviceRoleConfigured()) {
    const t = await getTranslations({ locale: b.locale, namespace: "booking" });
    return { status: "demo", whatsappText: `${t("title")} — E.CHABANGO\n\n${await summaryText(b, vehicle, est)}` };
  }

  const db = serviceClient();
  let reference: string | null = null;
  for (let attempt = 0; attempt < 5 && !reference; attempt++) {
    const candidate = newReference();
    const { error } = await db.from("bookings").insert({
      reference: candidate,
      user_id: me?.id ?? null,
      service: b.service,
      vehicle_slug: vehicle?.slug ?? null,
      vehicle_name: vehicle?.name ?? null,
      start_at: b.start.toISOString(),
      end_at: b.end.toISOString(),
      pickup_location: b.pickupLocation,
      pickup_address: b.pickupAddress,
      return_location: b.returnLocation,
      return_address: b.returnAddress,
      flight_number: b.flightNumber,
      customer_name: b.name,
      customer_phone: b.phone,
      customer_email: b.email,
      company_name: b.company,
      company_nif: b.nif,
      extras: b.extras,
      notes: b.notes,
      locale: b.locale,
      days: est.days,
      estimated_total_kz: est.total,
    });
    if (!error) reference = candidate;
    else if (error.code !== "23505") {
      console.error("createBooking:", error.message);
      return { status: "error", error: "generic" };
    }
  }
  if (!reference) return { status: "error", error: "generic" };

  // Remember the name for next time, and alert staff after the response is sent.
  if (me && !me.fullName) await db.from("profiles").upsert({ id: me.id, full_name: b.name, phone: me.phone });
  const ref = reference;
  after(() => notifyStaffNewBooking({ reference: ref, name: b.name, service: b.service, startAt: b.start }));

  redirect({ href: { pathname: "/reservar/obrigado", query: { ref: reference } }, locale: b.locale });
  return { status: "idle" };
}
