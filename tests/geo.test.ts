import test from "node:test";
import assert from "node:assert/strict";
import { BASE, distanceKm, etaMinutes, validCoord } from "../src/lib/geo.ts";

test("distance and ETA across Luanda", () => {
  const talatona = { lat: -8.915, lng: 13.185 };
  const km = distanceKm(BASE, talatona);
  assert.ok(km > 10 && km < 13, `got ${km}`);
  const eta = etaMinutes(talatona, BASE);
  assert.ok(eta > 30 && eta < 50, `got ${eta}`);
  assert.equal(etaMinutes(BASE, BASE), 2);
  assert.equal(validCoord(-8.8, 13.2), true);
  assert.equal(validCoord(120, 13.2), false);
  assert.equal(validCoord("x", 1), false);
});
