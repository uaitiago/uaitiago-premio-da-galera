import test from "node:test";
import assert from "node:assert/strict";
import { catalog } from "../src/lib/catalog.ts";
import { validate } from "../src/lib/event.ts";
test("60 categorias completas e únicas", () => {
  for (let i = 0; i < 4; i++)
    assert.equal(catalog.filter((c) => c.mode === i).length, 15);
  for (const field of ["title", "question", "description"]) {
    assert.equal(new Set(catalog.map((c) => c[field])).size, 60);
    assert.ok(catalog.every((c) => c[field].trim()));
  }
});
test("limites, duplicatas, prazo e categorias", () => {
  const names = Array.from({ length: 51 }, (_, i) => String(i));
  const future = "2099-12-31T20:00";
  assert.equal(validate(names.slice(1), future, 1), "");
  for (const list of [names, ["a"], ["a", "A"]])
    assert.ok(validate(list, future, 1));
  assert.ok(validate(["a", "b"], future, 0));
  assert.ok(validate(["a", "b"], "2020-01-01T12:00", 1));
});
