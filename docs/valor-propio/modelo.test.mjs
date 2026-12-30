// Pruebas del prototipo de valor propio, con números inventados: node --test docs/valor-propio/modelo.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { ajusteLiga, apertura, conInercia, esperadosDe, factorPremios, fondoSiguiente, objetivoLocal, objetivos, precioDe, precioSiguiente, puntosEsperados, segunPuesto, semilla } from "./modelo.mjs";

const cerca = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol, `${a} no es ${b}`);

test("precio y puntos esperados son inversas", () => {
  for (const v of [0.5, 2, 8, 15, 25]) cerca(precioDe(esperadosDe(v)), v);
});

test("sin partidos nuevos el objetivo es el precio de partida: nadie salta el día del cambio", () => {
  const precios = [0.5, 2, 8, 15, 25];
  const e = precios.map(v => puntosEsperados(semilla(v), []));
  const masa = precios.reduce((a, x) => a + x, 0);
  objetivos(e, masa).forEach((o, i) => cerca(o, precios[i], 1e-3));
});

test("más puntos nunca bajan el precio, y no jugar lo baja", () => {
  const s = semilla(10), de = p => precioDe(puntosEsperados(s, p));
  const serie = [0, 2, 4, 6, 10, 15].map(x => de([x]));
  serie.slice(1).forEach((x, i) => assert.ok(x > serie[i]));
  assert.ok(de([null]) < 10);
  assert.ok(de([null, null]) < de([null]));
});

test("la suma de objetivos es siempre la masa fijada", () => {
  cerca(objetivos([1, 2, 3, 4, 9], 60).reduce((a, x) => a + x, 0), 60, 1e-4);
});

test("ningún día pasa del tope, y se acaba llegando al objetivo", () => {
  let v = 5;
  for (let d = 0; d < 80; d++) {
    const n = precioSiguiente(v, 15);
    assert.ok(n >= v && n / v <= 1.05 + 1e-9);
    v = n;
  }
  cerca(v, 15, 0.01);
});

test("el precio de partida se acaba olvidando", () => {
  const muchos = Array(300).fill(5);
  cerca(puntosEsperados(semilla(1), muchos), puntosEsperados(semilla(25), muchos), 0.01);
});

test("una baja confirmada no toca el precio", () => {
  const s = semilla(10);
  cerca(puntosEsperados(s, ["baja", "baja"]), puntosEsperados(s, []));
});

test("la demanda sube con dos pujas, no con una, y baja si nadie quiere", () => {
  cerca(ajusteLiga(0, 10, [12, 11], true), 0.04);
  assert.equal(ajusteLiga(0, 10, [18], true), 0);
  cerca(ajusteLiga(0, 10, [], true), -0.02);
  assert.equal(ajusteLiga(0, 10, [], false), 0);
});

test("el fondo sube los premios hasta la mitad y nunca más allá", () => {
  cerca(factorPremios(30, 0, 8, 53), 28 / 53);
  assert.equal(factorPremios(0, 0, 80, 53), 0);
  cerca(factorPremios(0, 0, 80, 50, 10), 0.2);
  assert.equal(factorPremios(0, 0, 80, 50, 400), 0.5);
  assert.equal(factorPremios(90, 0, 0, 53), 1);
});

test("el fondo no reparte dos veces el mismo dinero", () => {
  assert.equal(fondoSiguiente(10, 30, 25), 15);
  assert.equal(fondoSiguiente(5, 0, 20), 0);
});

test("nadie llega a 26 M, ni con la demanda de su liga al máximo", () => {
  for (const e of [6, 9, 12]) assert.ok(precioDe(e) < 26);
  assert.ok(Math.max(...objetivos([1, 2, 9, 11], 45)) < 26);
  for (const b of [1, 13, 20, 25, 25.9]) assert.ok(objetivoLocal(b, 0.2) < 26 && objetivoLocal(b, 0.2) > b);
});

test("en un parón el precio sigue moviéndose hacia la forma reciente", () => {
  const racha = [4, 4, 10, 11, 12, 10, 9], mala = [6, 6, 1, 0, 2, null, 1];
  assert.equal(conInercia(5, racha, 4), 5);
  assert.ok(conInercia(5, racha, 8) > 5 && conInercia(5, racha, 14) > conInercia(5, racha, 8));
  assert.ok(conInercia(5, mala, 14) < 5);
});

test("un portero vale más que otro jugador con los mismos puntos, y tampoco salta el día del cambio", () => {
  assert.ok(precioDe(segunPuesto(4.5, true)) > precioDe(segunPuesto(4.5, false)));
  cerca(precioDe(segunPuesto(puntosEsperados(semilla(12, true), []), true)), 12);
});

test("una suma imposible avisa en vez de dar otra", () => {
  assert.throws(() => objetivos([1, 1], 7), RangeError);
});

test("la apertura respeta el techo desde el primer día", () => {
  assert.equal(apertura(30), 25.99);
  assert.equal(apertura(12), 12);
});
