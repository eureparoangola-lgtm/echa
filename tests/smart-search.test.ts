import test from "node:test";
import assert from "node:assert/strict";
import { parseQuery, recommend } from "../src/lib/smart-search.ts";
import { FLEET } from "../src/lib/fleet-data.ts";
import { cleanConvoy, convoyPerDay } from "../src/lib/convoy.ts";
import { roadGrade } from "../src/lib/vehicle-profile.ts";

test("reads a business request in Portuguese", () => {
  const i = parseQuery("Preciso de 2 carros para viagem de negócios com 6 pessoas ao Benfica amanhã");
  assert.equal(i.cars, 2);
  assert.equal(i.people, 6);
  assert.equal(i.occasion, "business");
  assert.equal(i.when, "tomorrow");
  const r = recommend(i, FLEET);
  assert.ok(r.length > 0);
  for (const p of r) {
    assert.equal(p.items[0].qty, 2);
    assert.ok(p.items[0].vehicle.seats >= 3);
    assert.equal(p.service, "with_driver");
  }
});

test("wedding: a car for the couple plus vans for the guests", () => {
  const i = parseQuery("Casamento em Talatona, carro dos noivos e van para 20 convidados");
  assert.equal(i.occasion, "wedding");
  assert.equal(i.people, 20);
  const r = recommend(i, FLEET);
  assert.equal(r[0].items[0].vehicle.slug, "mercedes-s500-2025");
  assert.ok(r[0].items.length === 2 && r[0].items[1].vehicle.category === "van");
  assert.ok(r[0].seats >= 20);
  assert.equal(r[0].service, "event");
});

test("province trips get 4x4s, in English too", () => {
  const i = parseQuery("weekend trip to Kalandula for four people, I drive");
  assert.equal(i.people, 4);
  assert.equal(i.driver, false);
  assert.equal(i.when, "weekend");
  const r = recommend(i, FLEET);
  assert.ok(r.length > 0);
  for (const p of r) assert.equal(roadGrade(p.items[0].vehicle), "province");
});

test("large groups get vans", () => {
  const r = recommend(parseQuery("transfer para 14 pessoas"), FLEET);
  assert.ok(r.length > 0);
  for (const p of r) assert.ok(p.seats >= 14);
});

test("convoys are cleaned and priced", () => {
  const c = cleanConvoy(
    [{ slug: "mercedes-s500-2025", qty: 1 }, { slug: "nope", qty: 1 }, { slug: "land-cruiser-lc300", qty: 99 }, { slug: "land-cruiser-lc300", qty: 2 }],
    FLEET,
  );
  assert.deepEqual(c.map((x) => [x.slug, x.qty]), [["mercedes-s500-2025", 1], ["land-cruiser-lc300", 2]]);
  assert.equal(convoyPerDay(c, FLEET), 1000000 + 2 * 600000);
  assert.equal(convoyPerDay([{ slug: "mini-autocarro", qty: 1 }], FLEET), null);
});
