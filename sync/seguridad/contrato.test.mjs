// Pruebas del contrato con la app de cláusulas usando datos anónimos de datos-prueba.mjs: el pool y las fichas de
// prueba cumplen la comprobación del árbitro, y esta avisa cuando un campo cambia de forma. Sin red.
import { test } from "node:test";
import assert from "node:assert/strict";
import { poolPrueba, fichaPrueba } from "./datos-prueba.mjs";
import { comprobarContrato } from "../arbitro/base.mjs";

const actual = { numero: 3, partidos: [] };

test("el pool de prueba cumple el contrato y es repetible", () => {
  const pool = poolPrueba();
  assert.deepEqual(comprobarContrato({ pool, actual }), []);
  assert.deepEqual(pool, poolPrueba());
  assert.ok(pool.jugadores.every(p => typeof p.id === "string" && [1, 2, 3, 4].includes(p.pos)));
  assert.equal(new Set(pool.jugadores.map(p => p.id)).size, pool.jugadores.length);
});

test("el pool de prueba admite la fuente de respaldo", () => {
  assert.equal(poolPrueba({ fuente: "futbolfantasy" }).fuente, "futbolfantasy");
});

test("avisa si la racha, el valor anterior, la foto o el escudo cambian de forma", () => {
  const pool = poolPrueba({ n: 1 });
  Object.assign(pool.jugadores[0], { r: "8,9", vp: "1000", f: 5, esc: {} });
  const avisos = comprobarContrato({ pool, actual });
  for (const k of ["«r»", "«vp»", "«f»", "«esc»"]) assert.ok(avisos.some(a => a.includes(k)), k);
});

test("la ficha de prueba trae los campos que enseña la pantalla del jugador", () => {
  const p = poolPrueba({ n: 1 }).jugadores[0];
  const f = fichaPrueba(p);
  assert.equal(f.nombre, p.n);
  for (const k of ["jornadas", "valores", "proximo", "partidos", "goles", "tarjetas"]) assert.ok(k in f, k);
  assert.ok(f.jornadas.every(j => "n" in j && "pts" in j && "jugo" in j));
});
