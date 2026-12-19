import { test } from "node:test";
import assert from "node:assert/strict";
import { estimate, newHandoverCode, newReference, rentalDays } from "../src/lib/pricing.ts";

const d = (s: string) => new Date(s);

test("rental days are charged per started 24 hours, minimum one", () => {
  assert.equal(rentalDays(d("2027-01-01T09:00:00+01:00"), d("2027-01-01T12:00:00+01:00")), 1);
  assert.equal(rentalDays(d("2027-01-01T09:00:00+01:00"), d("2027-01-02T09:00:00+01:00")), 1);
  assert.equal(rentalDays(d("2027-01-01T09:00:00+01:00"), d("2027-01-02T10:00:00+01:00")), 2);
  assert.equal(rentalDays(d("2027-01-02T09:00:00+01:00"), d("2027-01-01T09:00:00+01:00")), 0);
});

test("self-drive total is price per day times days", () => {
  const e = estimate({
    vehicle: { pricePerDay: 150000 },
    service: "self_drive",
    start: d("2027-01-01T09:00:00+01:00"),
    end: d("2027-01-04T09:00:00+01:00"),
    driverFeePerDay: null,
  });
  assert.deepEqual(e, { days: 3, vehicleTotal: 450000, driverTotal: 0, extrasTotal: 0, extrasToConfirm: false, discount: 0, total: 450000, needsQuote: false });
});

test("with driver needs a quote until the driver fee is set", () => {
  const base = {
    vehicle: { pricePerDay: 300000 },
    service: "with_driver" as const,
    start: d("2027-01-01T09:00:00+01:00"),
    end: d("2027-01-03T09:00:00+01:00"),
  };
  assert.equal(estimate({ ...base, driverFeePerDay: null }).total, null);
  assert.equal(estimate({ ...base, driverFeePerDay: 25000 }).total, 650000);
});

test("transfers, events, protocol and on-request vehicles always need a quote", () => {
  const span = { start: d("2027-01-01T09:00:00+01:00"), end: d("2027-01-01T18:00:00+01:00"), driverFeePerDay: 25000 };
  for (const service of ["transfer", "event", "protocol"] as const) {
    const e = estimate({ vehicle: { pricePerDay: 300000 }, service, ...span });
    assert.equal(e.needsQuote, true);
    assert.equal(e.total, null);
  }
  assert.equal(estimate({ vehicle: { pricePerDay: null }, service: "with_driver", ...span }).total, null);
});

test("references are ECH- plus six readable characters", () => {
  for (let i = 0; i < 200; i++) assert.match(newReference(), /^ECH-[2-9A-HJ-NP-Z]{6}$/);
});

test("app discount and extras", () => {
  const span = { start: new Date("2027-01-10T09:00:00+01:00"), end: new Date("2027-01-12T09:00:00+01:00") };
  const e = estimate({
    vehicle: { pricePerDay: 500000, listPricePerDay: 610000 },
    service: "self_drive",
    driverFeePerDay: null,
    extras: ["name_sign", "wifi"],
    ...span,
  });
  assert.equal(e.days, 2);
  assert.equal(e.discount, 220000);
  assert.equal(e.extrasToConfirm, true); // Wi-Fi price not published yet
  assert.equal(e.total, 1000000);
});

test("handover code is six digits", () => {
  assert.match(newHandoverCode(), /^\d{6}$/);
  assert.equal(newHandoverCode(() => 0.000001), "000001");
});
