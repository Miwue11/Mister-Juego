// Pruebas del prototipo «MPR 2» con números inventados. Ejecutar: node --test docs/fuentes-datos/mpr2.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { CFG, combinar2, defensaMixta, porteroS } from "./mpr2.mjs";
import { combinar } from "../../sync/mpr/completo/combinar.mjs";

const central = { C: 10, P: 15, D: 45, E: 20, A: 10 };
const envolver = d => Object.fromEntries(Object.entries(d).map(([k, S]) => [k, S == null ? null : { S }]));

test("con rho 1 sale exactamente el MPR actual", () => {
  const d = { C: 46, P: null, D: 30, E: null, A: 50 };
  assert.ok(Math.abs(combinar2(d, central, { ...CFG, rhoDimension: 1 }).bruta - combinar(envolver(d), central).bruta) < 1e-9);
});
test("lo que falta no es un cero", () => {
  const falta = combinar2({ C: 50, P: null, D: 50, E: null, A: 50 }, central).bruta;
  const cero = combinar2({ C: 50, P: 0, D: 50, E: 0, A: 50 }, central).bruta;
  assert.equal(falta, 50);
  assert.ok(cero < 40);
});
test("lo que falta acerca a lo normal, hacia arriba y hacia abajo", () => {
  const mal = { C: 46, P: null, D: 25, E: null, A: 50 }, bien = { C: 54, P: null, D: 75, E: null, A: 50 };
  assert.ok(combinar2(mal, central).bruta > combinar(envolver(mal), central).bruta);
  assert.ok(combinar2(bien, central).bruta < combinar(envolver(bien), central).bruta);
});
test("dos centrales del mismo equipo se distinguen por sus acciones", () => {
  assert.ok(defensaMixta({ equipo: 35, individual: 75 }).S > defensaMixta({ equipo: 35, individual: 30 }).S);
});
test("falte la mitad que falte, se estima igual y no cuenta como vista", () => {
  assert.deepEqual(defensaMixta({ equipo: 80 }), { S: 72.5, visto: 0.5 });
  assert.deepEqual(defensaMixta({ individual: 80 }), { S: 72.5, visto: 0.5 });
  assert.equal(defensaMixta({}), null);
  assert.equal(combinar2({ D: defensaMixta({ equipo: 80 }) }, { D: 45 }).cobertura, 0.5);
  assert.equal(combinar2({ D: defensaMixta({ equipo: 80, individual: 70 }) }, { D: 45 }).cobertura, 1);
});
test("sin nada visto no hay nota", () => {
  assert.equal(combinar2({ C: null, D: null }, central), null);
  assert.equal(porteroS({ paradas: null, goles: 1 }), null);
  assert.equal(porteroS({ paradas: 3, goles: null }), null);
});
test("el portero no paga un gol imparable como uno fácil", () => {
  assert.ok(porteroS({ paradas: 2, goles: 2, xgot: 1.7 }) > porteroS({ paradas: 2, goles: 2, xgot: 0.6 }));
});
