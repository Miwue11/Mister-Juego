// Pruebas de las votaciones (shared/reglas/votaciones.js): mayoría, empates, plazo vencido, miembros que se van
// a mitad y valores de opciones de liga. Sin base de datos: solo reglas puras.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as R from "../../shared/reglas.js";

const plazo = 1000;
const voto = (votos, extra = {}) => ({ votos, plazo, ...extra });

test("mayoría: más de la mitad de los miembros", () => {
  assert.deepEqual([1, 2, 3, 4, 5, 6, 12].map(R.mayoria), [1, 2, 2, 3, 3, 4, 7]);
});

test("resultadoVoto: aprueba en cuanto llega a la mayoría, sin esperar al plazo", () => {
  assert.equal(R.resultadoVoto(voto({ A: true, B: true, C: true }), 0, 5), "aprobada");
});

test("resultadoVoto: rechaza en cuanto ya no puede llegar a la mayoría", () => {
  assert.equal(R.resultadoVoto(voto({ A: true, B: false, C: false, D: false }), 0, 5), "rechazada");
});

test("resultadoVoto: sigue abierta mientras pueda cambiar y no venza el plazo", () => {
  assert.equal(R.resultadoVoto(voto({ A: true, B: false }), 0, 5), null);
  assert.equal(R.resultadoVoto(voto({}), 0, 5), null);
});

test("resultadoVoto: empate en una liga par se rechaza, nunca se aprueba", () => {
  assert.equal(R.resultadoVoto(voto({ A: true, B: true, C: false, D: false }), 0, 4), "rechazada");
  assert.equal(R.resultadoVoto(voto({ A: true, B: false }), 0, 2), "rechazada");
});

test("resultadoVoto: plazo vencido sin mayoría se rechaza; justo en el plazo ya cuenta como vencido", () => {
  const p = voto({ A: true, B: true });
  assert.equal(R.resultadoVoto(p, plazo - 1, 5), null);
  assert.equal(R.resultadoVoto(p, plazo, 5), "rechazada");
  assert.equal(R.resultadoVoto(p, plazo + 1e9, 5), "rechazada");
});

test("resultadoVoto: sin plazo cuenta como vencido y una propuesta sin votos no rompe", () => {
  assert.equal(R.resultadoVoto({}, 1, 5), "rechazada");
  assert.equal(R.resultadoVoto({ votos: null, plazo: 0 }, 0, 5), "rechazada");
});

test("resultadoVoto: liga de un solo miembro, su voto basta", () => {
  assert.equal(R.resultadoVoto(voto({ A: true }), 0, 1), "aprobada");
  assert.equal(R.resultadoVoto(voto({ A: false }), 0, 1), "rechazada");
});

test("resultadoVoto: si un miembro se va a mitad, baja el total y la mayoría se recalcula", () => {
  const p = voto({ A: true, B: true, C: false });
  assert.equal(R.resultadoVoto(p, 0, 5), null);          // con 5: hacen falta 3
  assert.equal(R.resultadoVoto(p, 0, 3), "aprobada");     // se van 2 sin votar: hacen falta 2
});

test("resultadoVoto: con la lista de miembros, el voto de quien ya se fue deja de contar", () => {
  const p = voto({ A: true, B: true, fantasma: true });
  assert.equal(R.resultadoVoto(p, 0, ["A", "B", "C", "D"]), null);          // 2 sí de 4: hacen falta 3
  assert.equal(R.resultadoVoto(p, 0, ["A", "B", "fantasma", "D"]), "aprobada"); // si sigue en la liga, cuenta
  assert.equal(R.resultadoVoto(voto({ A: true, B: false, fantasma: false }), 0, ["A", "B", "C"]), null);
  assert.equal(R.resultadoVoto(voto({ A: true, fantasma: true, otro: true }), plazo, ["A", "B", "C"]), "rechazada");
});

test("votosVigentes: sin lista cuenta todos; con lista solo los actuales", () => {
  const p = voto({ A: true, B: false, X: true });
  assert.equal(R.votosVigentes(p).length, 3);
  assert.deepEqual(R.votosVigentes(p, ["A", "B"]), [true, false]);
});

test("opcionValida: booleanos, selectores y números dentro de su rango", () => {
  assert.equal(R.opcionValida("capitan", false), false);
  assert.equal(R.opcionValida("capitan", "si"), null);
  assert.equal(R.opcionValida("ofertaMaquina", "valor"), "valor");
  assert.equal(R.opcionValida("ofertaMaquina", "toString"), null);
  assert.equal(R.opcionValida("maxPlantilla", 99), 30);
  assert.equal(R.opcionValida("maxPlantilla", 1), 15);
  assert.equal(R.opcionValida("maxPlantilla", "20.4"), 20);
});

test("opcionValida: millones se ajusta al paso y rechaza lo que no es número o no existe", () => {
  assert.equal(R.opcionValida("premio1", 7.3e6), 7.5e6);
  assert.equal(R.opcionValida("saldoInicial", 1e12), 300e6);
  assert.equal(R.opcionValida("premio1", "abc"), null);
  assert.equal(R.opcionValida("noExiste", 1), null);
  assert.equal(R.opcionValida("__proto__", 1), null);
});

test("opcionValida: ninguna opción de OPCIONES devuelve null con su valor inicial", () => {
  for (const k of Object.keys(R.OPCIONES)) assert.notEqual(R.opcionValida(k, R.CONFIG_INICIAL[k]), null, k);
});
