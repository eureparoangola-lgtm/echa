import { test } from "node:test";
import assert from "node:assert/strict";
import { validateBooking } from "../src/lib/booking.ts";
import { normalizePhone } from "../src/lib/format.ts";

const now = new Date("2027-01-01T08:00:00+01:00");
const valid = {
  service: "self_drive",
  vehicle: "hyundai-creta",
  start: "2027-01-02T09:00",
  end: "2027-01-04T09:00",
  pickupLocation: "address",
  pickupAddress: "Talatona, Rua 1",
  sameReturn: true,
  returnLocation: undefined,
  returnAddress: "",
  flightNumber: "",
  extras: ["child_seat"],
  name: "Ana Silva",
  phone: "923 456 789",
  email: "",
  company: "",
  nif: "",
  notes: "",
  consent: true,
  locale: "pt",
};

test("a complete request is accepted and normalised", () => {
  const r = validateBooking(valid, now);
  assert.equal(r.ok, true);
  if (!r.ok) return;
  assert.equal(r.value.phone, "+244923456789");
  assert.equal(r.value.start.toISOString(), "2027-01-02T08:00:00.000Z");
  assert.equal(r.value.returnLocation, "address");
  assert.equal(r.value.returnAddress, "Talatona, Rua 1");
  assert.equal(r.value.email, null);
});

test("errors point at the problem", () => {
  assert.deepEqual(validateBooking({ ...valid, end: "2027-01-01T09:00" }, now), { ok: false, error: "dates" });
  assert.deepEqual(validateBooking({ ...valid, start: "2026-12-30T09:00" }, now), { ok: false, error: "past" });
  assert.deepEqual(validateBooking({ ...valid, phone: "123" }, now), { ok: false, error: "phone" });
  assert.deepEqual(validateBooking({ ...valid, pickupAddress: "" }, now), { ok: false, error: "address" });
  assert.deepEqual(validateBooking({ ...valid, consent: false }, now), { ok: false, error: "consent" });
  assert.deepEqual(validateBooking({ ...valid, name: "" }, now), { ok: false, error: "name" });
  assert.deepEqual(validateBooking({ ...valid, extras: ["free_fuel"] }, now), { ok: false, error: "generic" });
});

test("airport pickup does not need an address", () => {
  const r = validateBooking({ ...valid, pickupLocation: "airport_aiaan", pickupAddress: "", flightNumber: "dt 652" }, now);
  assert.equal(r.ok, true);
  if (r.ok) assert.equal(r.value.flightNumber, "DT652");
});

test("phone numbers: Angolan and international", () => {
  assert.equal(normalizePhone("+244 923 456 789"), "+244923456789");
  assert.equal(normalizePhone("00244923456789"), "+244923456789");
  assert.equal(normalizePhone("923456789"), "+244923456789");
  assert.equal(normalizePhone("+351 912 345 678"), "+351912345678");
  assert.equal(normalizePhone("812345678"), null);
});
