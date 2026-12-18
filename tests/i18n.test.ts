import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const load = (l: string) => JSON.parse(readFileSync(new URL(`../messages/${l}.json`, import.meta.url), "utf8"));

function keys(o: Record<string, unknown>, prefix = ""): string[] {
  return Object.entries(o).flatMap(([k, v]) =>
    v && typeof v === "object" ? keys(v as Record<string, unknown>, `${prefix}${k}.`) : [`${prefix}${k}`],
  );
}

test("Portuguese and English have exactly the same keys", () => {
  const pt = keys(load("pt")).sort();
  const en = keys(load("en")).sort();
  assert.deepEqual(pt.filter((k) => !en.includes(k)), [], "missing in en.json");
  assert.deepEqual(en.filter((k) => !pt.includes(k)), [], "missing in pt.json");
});
