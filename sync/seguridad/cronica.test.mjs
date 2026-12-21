// Pruebas de la crónica de la jornada y del resumen de la temporada (shared/reglas), con datos inventados.
import { test } from "node:test";
import assert from "node:assert/strict";
import { cronicaJornada, resumenTemporada } from "../../shared/reglas.js";

const M = 1e6;
const fichajes = { 1: { dueno: "Ana", compra: 1 * M }, 2: { dueno: "Ana", compra: 10 * M }, 3: { dueno: "Beto", compra: 2 * M }, 4: { dueno: "Beto", compra: 5 * M }, 5: { dueno: "Beto", compra: 3 * M } };
const pts = { 1: { pts: 6, jugado: true }, 2: { pts: 1, jugado: true }, 3: { pts: 10, jugado: true }, 4: { pts: 0, jugado: true }, 5: { pts: 8, jugado: true } };
const alineaciones = { Ana: { titulares: [1, 2], banquillo: [], capitan: 2 }, Beto: { titulares: [3, 4], banquillo: [5], capitan: 3 } };
const detalle = { Ana: [{ id: 1, quien: 1, pts: 6, cap: false }, { id: 2, quien: 2, pts: 2, cap: true }], Beto: [{ id: 3, quien: 3, pts: 20, cap: true }, { id: 4, quien: 4, pts: 0, cap: false }] };
const premios = { Beto: { puesto: 1, pts: 20, total: 7 * M }, Ana: { puesto: 2, pts: 8, total: 6.5 * M } };
const puntos = { Ana: 8, Beto: 20 };

test("cronica: ganador, fichaje por millón, banquillazo, capitán y movimientos", () => {
  const c = cronicaJornada({ numero: 5, premios, puntos, detalle, alineaciones, pts, fichajes, totalesAntes: { Ana: 30, Beto: 20 } });
  assert.deepEqual(c.ganador, { m: "Beto", pts: 20, premio: 7 * M });
  assert.equal(c.fichaje.id, "1");                 // 6 pts por 1 M (el 3 da 10 por 2 M: 5/M)
  assert.equal(c.fichaje.porM, 6);
  assert.deepEqual(c.banquillazo, { m: "Beto", pts: 8 });
  assert.deepEqual(c.capitan, { m: "Ana", id: "2", pts: 1 });
  assert.deepEqual(c.sube, { m: "Beto", de: 2, a: 1 });
  assert.deepEqual(c.baja, { m: "Ana", de: 1, a: 2 });
});

test("cronica: sin capitán flojo ni banquillo no salen esas líneas", () => {
  const c = cronicaJornada({ numero: 5, premios, puntos, detalle, alineaciones: { Ana: { titulares: [1], banquillo: [], capitan: 1 } }, pts, fichajes, totalesAntes: { Ana: 0, Beto: 0 } });
  assert.equal(c.capitan, null);
  assert.equal(c.banquillazo, null);
});

test("temporada: puntos, ganadas, récord, fichajes y cara a cara", () => {
  const jornadas = [
    { numero: 1, puntos: { Ana: 50, Beto: 40 }, premios: { Ana: { puesto: 1 }, Beto: { puesto: 2 } }, detalle: { Ana: [{ quien: 1, pts: 10 }], Beto: [{ quien: 4, pts: 1 }] } },
    { numero: 2, puntos: { Ana: 30, Beto: 60 }, premios: { Beto: { puesto: 1 }, Ana: { puesto: 2 } }, detalle: { Ana: [{ quien: 1, pts: 8, cap: true }], Beto: [{ quien: 3, pts: 12 }] } },
    { numero: 3, puntos: { Ana: 45, Beto: 20 }, premios: { Ana: { puesto: 1 }, Beto: { puesto: 2 } }, detalle: {} }
  ];
  const t = resumenTemporada(jornadas, fichajes, { Ana: 20 * M, Beto: 10 * M });
  assert.equal(t.hasta, 3);
  assert.deepEqual(t.miembros.Ana, { pts: 125, jugadas: 3, ganadas: 2, mejor: { n: 1, pts: 50 }, porMillon: 6.3 });
  assert.deepEqual(t.records.jornada, { m: "Beto", n: 2, pts: 60 });
  assert.deepEqual(t.records.ganadas, { m: "Ana", n: 2 });
  assert.equal(t.fichajes.mejores[0].id, "1");     // 14 pts por 1 M
  assert.equal(t.fichajes.mejores[0].pts, 14);
  assert.equal(t.fichajes.peores[0].id, "2");      // 10 M sin puntos
  assert.deepEqual(t.cara, { Ana: { Beto: 2 }, Beto: { Ana: 1 } });
});

test("temporada: sin jornadas cerradas", () => {
  const t = resumenTemporada([], fichajes, {});
  assert.equal(t.jornadas, 0);
  assert.equal(t.records.jornada, null);
});
