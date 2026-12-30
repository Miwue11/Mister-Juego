// Pruebas del prototipo de valor propio, con números inventados: node --test docs/valor-propio/modelo.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { esperadosDe, objetivos, precioDe, precioSiguiente, puntosEsperados, semilla } from "./modelo.mjs";

const cerca = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol, `${a} no es ${b}`);

test("precio y puntos esperados son inversas", () => {
  for (const v of [0.5, 2, 8, 15, 25]) cerca(precioDe(esperadosDe(v)), v);
});

test("sin partidos nuevos el objetivo es el precio de partida: nadie salta el día del cambio", () => {
  const precios = [0.5, 2, 8, 15, 25];
  const e = precios.map(v => puntosEsperados(semilla(v), []));
  const masa = precios.reduce((a, x) => a + x, 0);
  objetivos(e, masa).forEach((o, i) => cerca(o, precios[i]));
});

test("más puntos nunca bajan el precio, y no jugar lo baja", () => {
  const s = semilla(10), de = p => precioDe(puntosEsperados(s, p));
  const serie = [0, 2, 4, 6, 10, 15].map(x => de([x]));
  serie.slice(1).forEach((x, i) => assert.ok(x > serie[i]));
  assert.ok(de([null]) < 10);
  assert.ok(de([null, null]) < de([null]));
});

test("la suma de objetivos es siempre la masa fijada", () => {
  cerca(objetivos([1, 2, 3, 4, 9], 60).reduce((a, x) => a + x, 0), 60);
});

test("ningún día pasa del tope, y se acaba llegando al objetivo", () => {
  let v = 5;
  for (let d = 0; d < 80; d++) {
    const n = precioSiguiente(v, 15);
    assert.ok(n >= v && n / v <= Math.exp(0.05) + 1e-9);
    v = n;
  }
  cerca(v, 15, 0.01);
});
