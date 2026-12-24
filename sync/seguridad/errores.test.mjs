// Pruebas del contador de errores de los móviles: el código que se guarda y el resumen del árbitro.
import { test } from "node:test";
import assert from "node:assert/strict";
import { textoErrores } from "../arbitro/errores.mjs";
import { pendientesDe } from "../../src/lib/inicio/pendientes.js";

const ahora = Date.now(), H = 36e5;
const docu = (id, d) => ({ id, data: () => d });

test("textoErrores: solo los de las últimas 24 h, de más a menos", () => {
  const t = textoErrores([docu("unavailable", { n: 1, ts: ahora - H, v: "abc1234" }), docu("permission-denied", { n: 5, ts: ahora - 2 * H, v: "abc1234" }), docu("viejo", { n: 9, ts: ahora - 30 * H, v: "x" })], ahora);
  assert.equal(t, "permission-denied ×5 (vabc1234), unavailable ×1 (vabc1234)");
});

test("textoErrores: nada reciente → null", () => {
  assert.equal(textoErrores([], ahora), null);
});

// Estado mínimo del juego para la tira «Pendiente».
const juego = (extra = {}) => ({
  me: "Ana", porId: { 1: { les: "rodilla" } }, misPujas: [], ofertasRecibidas: 0, jornadaJuego: null,
  plantillaDe: () => [{ id: 1 }, { id: 2 }, { id: 3 }],
  miEquipo: { saldo: 10, alineacion: { titulares: ["1", "2", "3"] } }, ...extra
});

test("pendientesDe: huecos, lesionados, ofertas, pujas y saldo negativo", () => {
  const l = pendientesDe(juego({ ofertasRecibidas: 1, misPujas: [{}, {}], miEquipo: { saldo: -5, alineacion: { titulares: ["1", "2", "3"] } } }));
  assert.deepEqual(l.map(p => p.clave), ["saldo", "huecos", "lesion", "ofertas", "pujas"]);
  assert.equal(l.find(p => p.clave === "huecos").texto, "8 huecos en tu once");
  assert.equal(l.find(p => p.clave === "ofertas").texto, "1 oferta");
});

test("pendientesDe: con la jornada en juego no hay huecos que arreglar", () => {
  const l = pendientesDe(juego({ jornadaJuego: { alineaciones: { Ana: {} }, cerrada: false } }));
  assert.deepEqual(l.map(p => p.clave), []);
});

test("pendientesDe: las ofertas abren su hoja en Mercado y las cesiones van a Mi equipo", () => {
  const l = pendientesDe(juego({ ofertasRecibidas: 3, cesiones: [{ estado: "pendiente", a: "Ana" }, { estado: "pendiente", a: "Beto" }], jornadaJuego: { alineaciones: {}, cerrada: false } }));
  assert.deepEqual(l.map(p => [p.texto, p.tab, p.params]), [["2 ofertas", "mercado", { ofertas: true }], ["1 cesión", "equipo", undefined]]);
});

test("pendientesDe: sin equipo, nada", () => {
  assert.deepEqual(pendientesDe(juego({ miEquipo: null })), []);
});
