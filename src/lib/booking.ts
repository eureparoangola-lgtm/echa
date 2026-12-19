import { z } from "zod";
import { EXTRAS_LIST } from "./extras.ts";
import { fromLuandaInput } from "./dates.ts";
import { normalizePhone } from "./format.ts";
import { DRESS, LANGUAGES, LOCATIONS, MUSIC, PAYMENT_METHODS, SERVICES, TRIP_MODES, type Preferences } from "./types.ts";

export type BookingErrorKey =
  | "generic"
  | "dates"
  | "past"
  | "phone"
  | "name"
  | "address"
  | "consent"
  | "vehicle"
  | "selfDrive"
  | "auth";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((s) => (s === "" ? null : s))
    .nullable()
    .optional()
    .transform((s) => s ?? null);

export const bookingSchema = z.object({
  service: z.enum(SERVICES),
  vehicle: optionalText(80),
  start: z.string(),
  end: z.string(),
  pickupLocation: z.enum(LOCATIONS),
  pickupAddress: optionalText(300),
  sameReturn: z.boolean(),
  returnLocation: z.enum(LOCATIONS).optional(),
  returnAddress: optionalText(300),
  flightNumber: optionalText(12),
  extras: z.array(z.enum(EXTRAS_LIST)).max(EXTRAS_LIST.length),
  name: z.string().trim().min(2).max(120),
  phone: z.string().trim().max(30),
  email: z
    .string()
    .trim()
    .max(200)
    .transform((s) => (s === "" ? null : s))
    .pipe(z.email().nullable()),
  company: optionalText(160),
  nif: optionalText(20),
  notes: optionalText(2000),
  consent: z.literal(true),
  locale: z.enum(["pt", "en"]),
  paymentMethod: z.enum(PAYMENT_METHODS).nullable().optional(),
  tripMode: z.enum(TRIP_MODES).nullable().optional(),
  preferences: z
    .object({
      ac: z.number().int().min(16).max(28).optional(),
      music: z.enum(MUSIC).optional(),
      water: z.boolean().optional(),
      language: z.enum(LANGUAGES).optional(),
      dress: z.enum(DRESS).optional(),
    })
    .strict()
    .nullable()
    .optional(),
  /** Raw convoy from the browser; the server action checks it against the fleet. */
  convoy: z.array(z.unknown()).max(12).nullable().optional(),
  source: z.enum(["web", "app"]).optional(),
});

export type BookingInput = z.input<typeof bookingSchema>;

export type ValidBooking = {
  service: (typeof SERVICES)[number];
  vehicleSlug: string | null;
  start: Date;
  end: Date;
  pickupLocation: (typeof LOCATIONS)[number];
  pickupAddress: string | null;
  returnLocation: (typeof LOCATIONS)[number];
  returnAddress: string | null;
  flightNumber: string | null;
  extras: string[];
  name: string;
  phone: string;
  email: string | null;
  company: string | null;
  nif: string | null;
  notes: string | null;
  locale: "pt" | "en";
  paymentMethod: (typeof PAYMENT_METHODS)[number] | null;
  tripMode: (typeof TRIP_MODES)[number] | null;
  preferences: Preferences | null;
  convoy: unknown[];
  source: "web" | "app";
};

/** Validates a booking request. Vehicle existence and self-drive rules are checked by the caller. */
export function validateBooking(
  input: unknown,
  now = new Date(),
): { ok: true; value: ValidBooking } | { ok: false; error: BookingErrorKey } {
  const parsed = bookingSchema.safeParse(input);
  if (!parsed.success) {
    const field = parsed.error.issues[0]?.path[0];
    if (field === "name") return { ok: false, error: "name" };
    if (field === "consent") return { ok: false, error: "consent" };
    if (field === "email") return { ok: false, error: "generic" };
    return { ok: false, error: "generic" };
  }
  const d = parsed.data;
  const start = fromLuandaInput(d.start);
  const end = fromLuandaInput(d.end);
  if (!start || !end || end <= start) return { ok: false, error: "dates" };
  // Allow a small margin so a form filled in a few minutes ago still passes.
  if (start.getTime() < now.getTime() - 30 * 60 * 1000) return { ok: false, error: "past" };
  const phone = normalizePhone(d.phone);
  if (!phone) return { ok: false, error: "phone" };

  const returnLocation = d.sameReturn ? d.pickupLocation : (d.returnLocation ?? d.pickupLocation);
  const returnAddress = d.sameReturn ? d.pickupAddress : d.returnAddress;
  if (d.pickupLocation === "address" && !d.pickupAddress) return { ok: false, error: "address" };
  if (returnLocation === "address" && !returnAddress) return { ok: false, error: "address" };

  return {
    ok: true,
    value: {
      service: d.service,
      vehicleSlug: d.vehicle,
      start,
      end,
      pickupLocation: d.pickupLocation,
      pickupAddress: d.pickupLocation === "address" ? d.pickupAddress : null,
      returnLocation,
      returnAddress: returnLocation === "address" ? returnAddress : null,
      flightNumber: d.flightNumber ? d.flightNumber.toUpperCase().replace(/\s+/g, "") : null,
      extras: d.extras,
      name: d.name,
      phone,
      email: d.email,
      company: d.company,
      nif: d.nif,
      notes: d.notes,
      locale: d.locale,
      paymentMethod: d.paymentMethod ?? null,
      tripMode: d.tripMode ?? null,
      preferences: d.preferences && Object.keys(d.preferences).length ? d.preferences : null,
      convoy: d.convoy ?? [],
      source: d.source ?? "web",
    },
  };
}
