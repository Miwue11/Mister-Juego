import test from "node:test";
import assert from "node:assert/strict";
import { estadoForma } from "../../src/lib/forma.js";

test("cuenta las tres últimas notas jugadas", () => {
  assert.equal(estadoForma([0, 0, 6, 6, 6]), "forma");
  assert.equal(estadoForma([9, 9, 2, null, 2, 2]), "mala");
  assert.equal(estadoForma([3, 4, 5]), "normal");
});

test("sin notas, normal", () => {
  assert.equal(estadoForma([null, null]), "normal");
  assert.equal(estadoForma(undefined), "normal");
});
