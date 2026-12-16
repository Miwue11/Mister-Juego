// Pruebas del ritmo del árbitro (cuándo toca pasada completa y cuándo se puede esperar).
import test from "node:test";
import assert from "node:assert/strict";
import { tocaPasada, hayPartidoCerca, cercaDeTanda, horasDePartidos, MIN_FRIA } from "../arbitro/ritmo.mjs";

const min = 60e3, h = 36e5;
const MEDIODIA = Date.UTC(2026, 11, 16, 11, 0); // 12:00 en Madrid (invierno): lejos de las tandas de las 5:00 y las 17:00

test("sin revisión previa toca siempre", () => assert.equal(tocaPasada({ ahora: MEDIODIA, ultima: 0, horas: [] }), true));
test("fuera de partidos y tandas, espera MIN_FRIA minutos", () => {
  assert.equal(tocaPasada({ ahora: MEDIODIA, ultima: MEDIODIA - 10 * min, horas: [] }), false);
  assert.equal(tocaPasada({ ahora: MEDIODIA, ultima: MEDIODIA - MIN_FRIA * min, horas: [] }), true);
});
test("con un partido en juego toca cada pasada", () => {
  const horas = [MEDIODIA - h];
  assert.equal(tocaPasada({ ahora: MEDIODIA, ultima: MEDIODIA - 10 * min, horas }), true);
});
test("un partido lejano no calienta", () => {
  assert.equal(hayPartidoCerca([MEDIODIA + 5 * h], MEDIODIA), false);
  assert.equal(hayPartidoCerca([MEDIODIA - 6 * h], MEDIODIA), false);
});
test("alrededor del cierre de las 17:00 (Madrid) toca cada pasada", () => {
  const cierre = Date.UTC(2026, 11, 16, 16, 0);
  assert.equal(cercaDeTanda(cierre - 10 * min), true);
  assert.equal(cercaDeTanda(cierre + 20 * min), true);
  assert.equal(cercaDeTanda(cierre + 2 * h), false);
  assert.equal(cercaDeTanda(MEDIODIA), false);
});
test("horasDePartidos aplana el calendario e ignora huecos", () => {
  assert.deepEqual(horasDePartidos({ 1: { partidos: [{ ts: 5 }, { ts: 0 }] }, 2: null, 3: { partidos: [{ ts: 7 }] } }), [5, 7]);
});
