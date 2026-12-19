import type { Service, Vehicle } from "./types.ts";
import { extrasTotal } from "./extras.ts";

const DAY_MS = 24 * 60 * 60 * 1000;

/** Rental days, charged per started 24 hours, minimum 1. */
export function rentalDays(start: Date, end: Date): number {
  const ms = end.getTime() - start.getTime();
  if (!Number.isFinite(ms) || ms <= 0) return 0;
  return Math.max(1, Math.ceil(ms / DAY_MS));
}

export type Estimate = {
  days: number;
  vehicleTotal: number | null;
  driverTotal: number | null;
  /** Priced extras (Wi-Fi, decoration...). */
  extrasTotal: number;
  /** Some chosen extras have no published price yet: the team confirms them. */
  extrasToConfirm: boolean;
  /** List price minus price, for the days booked ("Desconto App"). */
  discount: number;
  /** null when any part is "on request": the team sends a quote. */
  total: number | null;
  needsQuote: boolean;
};

/** Services always priced by the team (routes, events, protocol). */
export const QUOTE_SERVICES: readonly Service[] = ["transfer", "event", "protocol"];

export function estimate(opts: {
  vehicle: (Pick<Vehicle, "pricePerDay"> & Partial<Pick<Vehicle, "listPricePerDay">>) | null;
  service: Service;
  start: Date;
  end: Date;
  driverFeePerDay: number | null;
  extras?: readonly string[];
}): Estimate {
  const days = rentalDays(opts.start, opts.end);
  const vehicleTotal =
    opts.vehicle && opts.vehicle.pricePerDay != null ? opts.vehicle.pricePerDay * days : null;
  const needsDriver = opts.service !== "self_drive";
  const driverTotal = !needsDriver
    ? 0
    : opts.driverFeePerDay != null
      ? opts.driverFeePerDay * days
      : null;
  const needsQuote =
    QUOTE_SERVICES.includes(opts.service) || vehicleTotal == null || driverTotal == null;
  const ex = extrasTotal(opts.extras ?? [], days);
  const list = opts.vehicle?.listPricePerDay ?? null;
  const price = opts.vehicle?.pricePerDay ?? null;
  const discount = list != null && price != null && list > price ? (list - price) * days : 0;
  return {
    days,
    vehicleTotal,
    driverTotal,
    extrasTotal: ex.total,
    extrasToConfirm: ex.toConfirm,
    discount,
    total: needsQuote || vehicleTotal == null || driverTotal == null ? null : vehicleTotal + driverTotal + ex.total,
    needsQuote,
  };
}

/** Booking reference such as ECH-7K3Q9P: no 0/O or 1/I so it reads well over the phone. */
export function newReference(random: () => number = Math.random): string {
  const alphabet = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
  let s = "";
  for (let i = 0; i < 6; i++) s += alphabet[Math.floor(random() * alphabet.length)];
  return `ECH-${s}`;
}

/** Six-digit code the customer shows the driver at handover ("Chave digital"). */
export function newHandoverCode(random: () => number = Math.random): string {
  return String(Math.floor(random() * 1_000_000)).padStart(6, "0");
}
