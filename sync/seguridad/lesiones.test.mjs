// Pruebas del estado médico de un jugador (shared/reglas/lesiones.js) y de su círculo en pantalla (Semaforo.jsx).
import { test } from "node:test";
import assert from "node:assert/strict";
import { tipoLesion } from "../../shared/reglas.js";

test("tipoLesion: sin texto es sano", () => {
  for (const v of [null, undefined, "", "   ", false]) assert.equal(tipoLesion(v), null);
});

test("tipoLesion: cualquier texto de lesión es lesión", () => {
  for (const v of ["Lesionado", "Rotura de fibras", "Esguince de tobillo", "Lesión muscular"]) assert.equal(tipoLesion(v), "lesion");
});

test("tipoLesion: duda y molestias se reconocen por el texto", () => {
  for (const v of ["Duda", "En duda por molestias", "Molestias en el tobillo", "Está tocado", "Probable para el domingo"]) assert.equal(tipoLesion(v), "duda", v);
});

test("tipoLesion: una palabra que solo contiene «duda» no cuenta", () => {
  assert.equal(tipoLesion("Lesión sin dudas de gravedad"), "duda");
  assert.equal(tipoLesion("Intradudable"), "lesion");
});
