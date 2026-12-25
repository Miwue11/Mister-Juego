// Pruebas del árbitro sin base de datos: cada paso es un módulo y sus cuentas se prueban sueltas.
// Se usa una base de datos falsa que solo apunta lo que se escribiría.
import { test } from "node:test";
import assert from "node:assert/strict";
import { Caja, disponibles, plantillaDe, valorDe, valorPlantilla, vistaLiga, quitarDeAlineacion } from "../arbitro/base.mjs";
import { tandaOfertas } from "../arbitro/mercado.mjs";
import { problemasOnce, textoProblemas } from "../arbitro/jornada.mjs";
import * as acuerdos from "../arbitro/acuerdos.mjs";
import * as inicio from "../arbitro/inicio.mjs";
import * as mercado from "../arbitro/mercado.mjs";
import * as jornada from "../arbitro/jornada.mjs";
import { CONFIG_INICIAL, cfg, valorJuego } from "../../shared/reglas.js";

// Firestore de mentira: guarda las escrituras en una lista.
function dbFalsa() {
  const escrito = [];
  let n = 0;
  const ref = ruta => ({ ruta, doc: () => ref(`${ruta}/auto${++n}`) });
  const batch = () => ({
    set: (r, datos, op) => escrito.push({ ruta: r.ruta, datos, op }),
    update: (r, datos) => escrito.push({ ruta: r.ruta, datos, update: true }),
    delete: r => escrito.push({ ruta: r.ruta, borrar: true }),
    commit: async () => {}
  });
  return { escrito, doc: ruta => ref(ruta), collection: ruta => ref(ruta), batch };
}

const estado = () => ({
  poolById: { 1: { v: 10e6, n: "Uno", pos: 1 }, 2: { v: 4e6, n: "Dos", pos: 2, les: true }, 3: { v: 1e6, n: "Tres", pos: 3 } },
  ajuste: { 1: 0.1 },
  fichajes: { 1: { dueno: "Ana" }, 2: { dueno: "Ana" }, 3: { dueno: "Beto", cesion: { a: "Ana", hasta: Date.now() + 864e5 } } },
  // Como en la base de datos real: los jugadores van como texto.
  equipos: { Ana: { alineacion: { formacion: "4-4-2", titulares: ["1", "2"], banquillo: ["3"], capitan: "2" } } }
});

test("todos los pasos del árbitro siguen existiendo", () => {
  for (const f of ["vaciar", "iniciar"]) assert.equal(typeof inicio[f], "function", f);
  for (const f of ["mercado", "ventasAlMercado", "plantillas", "publicarValores", "tandaOfertas"]) assert.equal(typeof mercado[f], "function", f);
  for (const f of ["chequeoSaldo", "recordatorios", "fijarAlineaciones", "puntuarJornadas"]) assert.equal(typeof jornada[f], "function", f);
  for (const f of ["cesiones", "ofertas", "votaciones"]) assert.equal(typeof acuerdos[f], "function", f);
});

test("valor y plantilla: el valor del juego con su ajuste", () => {
  const s = estado();
  assert.equal(valorDe(s, 1), valorJuego(10e6, 0.1));
  assert.deepEqual(plantillaDe(s, "Ana").sort(), ["1", "2"]);
  assert.equal(valorPlantilla(s, "Ana"), valorJuego(10e6, 0.1) + valorJuego(4e6, undefined));
});

test("disponibles: los tuyos sin ceder y los que te han cedido", () => {
  const s = estado();
  assert.deepEqual(disponibles(s, "Ana").sort(), ["1", "2", "3"]);
  assert.deepEqual(disponibles(s, "Beto"), []);
});

test("la caja mueve el saldo privado y apunta el movimiento", async () => {
  const db = dbFalsa();
  const caja = new Caja(db);
  await caja.mov("Ana", 1234.4, "Premio", "premio");
  await caja.flush();
  const saldo = db.escrito.find(e => e.ruta === "juegoSaldos/Ana");
  const mov = db.escrito.find(e => e.ruta.startsWith("juegoMovs/"));
  assert.ok(saldo && saldo.op?.merge, "escribe juegoSaldos con merge");
  assert.deepEqual(mov.datos.member, "Ana");
  assert.equal(mov.datos.cantidad, 1234);
  assert.ok(!db.escrito.some(e => e.ruta.startsWith("juegoEquipos")), "el saldo ya no va en el equipo");
});

test("quitar de la alineación limpia titulares, banquillo y capitán", async () => {
  const db = dbFalsa();
  const s = estado();
  const caja = new Caja(db);
  await quitarDeAlineacion(caja, s, "Ana", "2");
  assert.deepEqual(s.equipos.Ana.alineacion.titulares, ["1"]);
  assert.equal(s.equipos.Ana.alineacion.capitan, null);
});

test("vista de liga: lo del juego va dentro de la liga y lo común no", () => {
  const rutas = [];
  const raiz = { doc: r => rutas.push(r), collection: r => rutas.push(r), batch: () => ({}) };
  const v = vistaLiga(raiz, "ABC234");
  v.doc("juego/config"); v.collection("juegoEquipos"); v.doc("pool/actual"); v.doc("jornadas/5");
  assert.deepEqual(rutas, ["ligas/ABC234/juego/config", "ligas/ABC234/juegoEquipos", "pool/actual", "jornadas/5"]);
});

test("recordatorios: huecos, lesionados y capitán", () => {
  const s = estado();
  const c = cfg({ capitanAuto: false });
  const p = problemasOnce(s, "Ana", c);
  assert.equal(p.huecos, 9);
  assert.deepEqual(p.lesionados, ["2"]);
  assert.equal(p.sinCapitan, false);
  assert.match(textoProblemas(s, p, c), /9 huecos \(se rellenarán solos\), lesionado: Dos/);
});

test("ofertas de la liga: solo a jugadores en venta desde antes de la tanda", () => {
  const s = estado();
  const items = [{ id: "1", vendedor: "Ana", desde: 0 }, { id: "3" }, { id: "2", vendedor: "Ana", desde: Date.now() + 1e9 }];
  const { items: out, nuevas } = tandaOfertas(s, items, cfg(CONFIG_INICIAL));
  assert.equal(nuevas.length, 1);
  assert.equal(nuevas[0].id, "1");
  assert.equal(out[0].oferta.estado, "pendiente");
  assert.equal(out[1], items[1]);
});

test("contrato con la app de cláusulas: avisa si los datos no encajan, sin romper nada", async () => {
  const { comprobarContrato } = await import("../arbitro/base.mjs");
  const bien = { pool: [{ id: "1", n: "Uno", pos: 1, v: 1e6 }], actual: { numero: 3, partidos: [] } };
  assert.deepEqual(comprobarContrato(bien), []);
  const mal = { pool: { jugadores: [{ id: 1, n: "Uno", pos: 1 }] }, actual: { numero: 3 } };
  const avisos = comprobarContrato(mal);
  assert.ok(avisos.some(a => a.includes("«v»")));
  assert.ok(avisos.some(a => a.includes("no es texto")));
  assert.ok(avisos.some(a => a.includes("sin partidos")));
});

// Un db mínimo para ventasAlMercado: doc().update/delete devuelven promesas y se apunta lo escrito.
function dbVentas() {
  const escrito = [];
  const ref = ruta => ({ ruta, update: async datos => { escrito.push({ ruta, datos }); }, delete: async () => { escrito.push({ ruta, borrar: true }); } });
  return { escrito, doc: ref };
}

// Estado con una venta de la liga YA ACEPTADA por Ana y una respuesta suya que la rechaza (deshacerla).
const estadoVenta = (saldo, limite) => ({
  fichajes: { 1: { dueno: "Ana", id: "1" } },
  equipos: { Ana: { saldo, limite } },
  mercado: { items: [{ id: "1", vendedor: "Ana", desde: 0, oferta: { cantidad: 5e6, ts: 100, estado: "aceptada" } }] },
  ventas: { 1: { vendedor: "Ana", desde: 0, respuesta: { estado: "rechazada", ts: 200 } } },
});

test("venta aceptada: si ya gastaste el dinero, no se puede deshacer", async () => {
  // Deuda máxima 5M (incluye la venta); saldo -4M. Sin la venta la deuda baja a 0 y -4M se pasa: no se deshace.
  const s = estadoVenta(-4e6, 5e6);
  await mercado.ventasAlMercado(dbVentas(), s);
  assert.equal(s.mercado.items[0].oferta.estado, "aceptada", "la venta se mantiene");
});

test("venta aceptada: si no has gastado ese dinero, sí se puede deshacer", async () => {
  // Saldo 0; sin la venta la deuda baja a 0 y 0 cuadra: la respuesta de rechazo entra.
  const s = estadoVenta(0, 5e6);
  await mercado.ventasAlMercado(dbVentas(), s);
  assert.equal(s.mercado.items[0].oferta.estado, "rechazada", "la venta se deshace");
});
