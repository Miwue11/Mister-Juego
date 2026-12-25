// Pruebas de la flecha de cambio de la gráfica de puntos (src/lib/partidos/cambios.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import { cambioDe } from "../../src/lib/partidos/cambios.js";

const ev = (...cs) => cs.map(c => ({ c, m: 60 }));

test("cambioDe: titular que termina el partido o sin eventos no lleva flecha", () => {
  for (const v of [undefined, [], ev("goal", "yellow")]) assert.equal(cambioDe(v), null);
});

test("cambioDe: entrar y salir del banquillo cuenta como entrar", () => {
  assert.equal(cambioDe(ev("sub_in")), "entra");
  assert.equal(cambioDe(ev("sub_in", "sub_out")), "entra");
});

test("cambioDe: titular cambiado", () => {
  assert.equal(cambioDe(ev("goal", "sub_out")), "cambiado");
});
