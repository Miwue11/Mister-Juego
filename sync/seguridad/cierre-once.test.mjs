// Pruebas de lo que el árbitro publica para las reglas: hasta cuándo se cambia el once (cierreOnce)
// y cuándo se cierran los clausulazos. Sin base de datos real.
import { test } from "node:test";
import assert from "node:assert/strict";
import { cierreOnce } from "../arbitro/jornada/cierreOnce.mjs";
import { clausulasCerradas } from "../../shared/reglas.js";

const H = 36e5, ahora = Date.now();
const jornada = (numero, inicio) => ({ numero, partidos: [{ ts: inicio }, { ts: inicio + 2 * H }] });

test("cierreOnce: el primer partido de la jornada actual sin once fijado", () => {
  const s = { actual: jornada(10, ahora + 5 * H), calendario: { jornadas: {} }, config: { desdeJornada: 1 } };
  assert.equal(cierreOnce(s), ahora + 5 * H);
});

test("cierreOnce: ya empezada y sin fijar, sigue cerrado (hora pasada)", () => {
  const s = { actual: jornada(10, ahora - H), calendario: { jornadas: {} }, config: { desdeJornada: 1 } };
  assert.equal(cierreOnce(s), ahora - H);
});

test("cierreOnce: con el once ya fijado no cierra nada (null)", () => {
  const s = { actual: jornada(10, ahora - H), calendario: { jornadas: {} }, config: { desdeJornada: 1 }, fijadas: new Set([10]) };
  assert.equal(cierreOnce(s), null);
});

test("cierreOnce: una jornada que aún no puntúa en la liga no cuenta", () => {
  const s = { actual: jornada(10, ahora + H), calendario: { jornadas: {} }, config: { desdeJornada: 11 } };
  assert.equal(cierreOnce(s), null);
});

test("cierreOnce: un adelantado de la siguiente cierra antes", () => {
  const cal = { 11: { partidos: [{ ts: ahora + 2 * H, estado: "fixture" }] } };
  const s = { actual: jornada(10, ahora + 30 * H), calendario: { jornadas: cal }, config: { desdeJornada: 1 } };
  assert.equal(cierreOnce(s), ahora + 2 * H);
});

test("cierreOnce: sin partidos con hora no devuelve Infinity", () => {
  assert.equal(cierreOnce({ actual: { numero: 10, partidos: [] }, calendario: { jornadas: {} }, config: {} }), null);
});

test("clausulazos: cerrados desde 24 h antes y abiertos justo al empezar el primer partido", () => {
  const inicio = ahora + 48 * H, jornadas = [{ partidos: [{ ts: inicio, estado: "fixture" }, { ts: inicio + 3 * H, estado: "fixture" }] }];
  for (const [t, cerrado] of [[inicio - 24 * H - 1, false], [inicio - 24 * H, true], [inicio - 1, true], [inicio, false], [inicio + H, false]])
    assert.equal(clausulasCerradas(jornadas, t), cerrado, String(t - inicio));
});
