// Pruebas de shared/reglas/valor-clausulas.js: valor mixto, cláusula, subidas, bajadas y deuda máxima.
// Sin base de datos: los precios deben ser los mismos que calculan firestore.rules (ver paridad.test.mjs).
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  AJUSTE_MAX, valorJuego, nuevoAjuste, clausulaBaseDe, clausulaInicial, pasoClausula, clausulaN, clausulaDe,
  costeSubida, devolucionBajada, costeCambio, maxSaltos
} from "../../shared/reglas/valor-clausulas.js";
import { clausulasCerradas } from "../../shared/reglas/jornadas.js";

const C = {};                 // config por defecto: cláusula al 150 %
const f0 = { clausulaBase: 30e6, subidas: 0 };

test("valor mixto: el ajuste no pasa de ±20 % y nunca baja de 100.000", () => {
  assert.equal(valorJuego(10e6, 0), 10e6);
  assert.equal(valorJuego(10e6, 5), 12e6);
  assert.equal(valorJuego(10e6, -5), 8e6);
  assert.equal(valorJuego(10e6, "x"), 10e6);
  assert.equal(valorJuego(0, 0), 100000);
  assert.equal(valorJuego(undefined), 100000);
});

test("ajuste tras una venta: sube un cuarto de la prima y respeta el tope", () => {
  assert.ok(Math.abs(nuevoAjuste(0, 12e6, 10e6) - 0.05) < 1e-9);
  assert.equal(nuevoAjuste(0.19, 20e6, 10e6), AJUSTE_MAX);
  assert.equal(nuevoAjuste(-0.19, 1e6, 10e6), -AJUSTE_MAX);
  assert.equal(nuevoAjuste(0.1, 5e6, 0), 0.1);
});

test("cláusula inicial: la mayor entre la base del fichaje y el % del valor", () => {
  assert.equal(clausulaBaseDe(10e6, 8e6, C), 15e6);
  assert.equal(clausulaBaseDe(8e6, 10e6, { clausulaPct: 200 }), 20e6);
  assert.equal(clausulaInicial({ clausulaBase: 9e6 }, 10e6, C), 15e6);
  assert.equal(clausulaInicial({ clausulaBase: 30e6 }, 10e6, C), 30e6);
});

test("cada salto suma un tercio de la inicial, sin interés compuesto", () => {
  assert.equal(pasoClausula(f0, 10e6, C), 10e6);
  assert.deepEqual([0, 1, 2, 3].map(n => clausulaN(f0, 10e6, C, n)), [30e6, 40e6, 50e6, 60e6]);
  assert.equal(clausulaDe({ ...f0, subidas: 2 }, 10e6, C), 50e6);
  assert.equal(clausulaDe({ clausulaBase: 30e6 }, 10e6, C), 30e6);
});

test("subir cuesta el 40 % de lo que sube; bajar devuelve la mitad de ese coste", () => {
  assert.equal(costeSubida(f0, 10e6, C, 0), 4e6);
  assert.equal(costeSubida(f0, 10e6, C, 5), 4e6);
  assert.equal(devolucionBajada(f0, 10e6, C, 1), 2e6);
  assert.equal(devolucionBajada(f0, 10e6, C, 3), 2e6);
});

test("subir y volver a bajar nunca da dinero gratis", () => {
  for (const n of [1, 2, 5]) {
    const sube = costeCambio(f0, 10e6, C, 0, n), baja = costeCambio(f0, 10e6, C, n, 0);
    assert.ok(sube > 0 && baja < 0);
    assert.ok(sube + baja > 0, `subir ${n} y bajar ${n} debe costar algo`);
    assert.equal(baja, -n * 2e6);
  }
  assert.equal(costeCambio(f0, 10e6, C, 2, 2), 0);
});

test("cambio de varios saltos = suma de los pasos sueltos", () => {
  const f = { clausulaBase: 25341633 };
  let suma = 0;
  for (let n = 0; n < 4; n++) suma += costeSubida(f, 0, C, n);
  assert.equal(costeCambio(f, 0, C, 0, 4), suma);
});

test("deuda máxima: maxSaltos solo cuenta los pasos que se pueden pagar", () => {
  assert.equal(maxSaltos(f0, 10e6, C, 0, 0), 0);
  assert.equal(maxSaltos(f0, 10e6, C, 0, 3.9e6), 0);
  assert.equal(maxSaltos(f0, 10e6, C, 0, 4e6), 1);
  assert.equal(maxSaltos(f0, 10e6, C, 0, 12e6), 3);
  assert.equal(maxSaltos(f0, 10e6, C, 2, 8e6), 4);
  assert.equal(maxSaltos(f0, 10e6, C, 0, 1e12), 12);       // tope de pasos
  assert.equal(maxSaltos(f0, 10e6, C, 0, -1), 0);          // saldo y deuda negativos
});

test("clausulazo: cerrado solo en las 24 h antes de que empiece una jornada", () => {
  const inicio = Date.UTC(2026, 11, 12, 20, 0);
  const jn = { partidos: [{ ts: inicio }] };
  const mal = ts => clausulasCerradas([jn], ts);
  assert.equal(mal(inicio - 25 * 36e5), false);
  assert.equal(mal(inicio - 23 * 36e5), true);
  assert.equal(mal(inicio + 1), false);
  assert.equal(clausulasCerradas([null, undefined], inicio - 1), false);
});
