// Pruebas de los casos límite de las jornadas (shared/reglas/jornadas.js) y del cierre de premios del árbitro
// (sync/arbitro/jornada.mjs): aplazados, adelantados, jornadas vivas, cancelados, y que el premio ni se cobre
// dos veces ni se cierre con un aplazado abierto. Sin base de datos: se usa una en memoria.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as R from "../../shared/reglas.js";
import { puntuarJornadas } from "../arbitro/jornada.mjs";
import { now } from "../arbitro/base.mjs";
import { actualizarNotas, notasCompletas } from "../notas.mjs";
import { conDiferencias, revisarJornada } from "../diag/revisarJornada.mjs";
import { puntosJornada } from "../arbitro/jornada/puntos.mjs";
import { pendientesDeCierre } from "../../src/state/derivados.js";
import { campeonDe } from "../../src/lib/campeon.js";

const D = 864e5, H = 36e5;
const base = Date.UTC(2026, 2, 14, 18);
const p = (dias, estado = "fixture", extra = {}) => ({ id: "x" + Math.random(), ts: base + dias * D, estado, ...extra });
const grueso = (estado = "fixture") => [0, 0.1, 0.2, 1, 1.1, 1.2, 2, 2.1, 2.2].map(d => p(d, estado));

test("bloque de jornada: un partido sin fecha es aplazado", () => {
  const sinFecha = { id: "s", estado: "postponed" };
  const b = R.bloqueJornada([...grueso(), sinFecha]);
  assert.deepEqual(b.aplazados, [sinFecha]);
  assert.equal(b.principal.length, 9);
});

test("bloque de jornada: a 5 días justos del grueso sigue siendo del bloque principal; pasado de ahí, no", () => {
  const medT = base + 1.1 * D;         // mediana con un partido más al final (el quinto de diez)
  const med = base + 1 * D;            // mediana con un partido más al principio
  const justo = { id: "j", ts: medT + 5 * D, estado: "fixture" };
  const pasado = { id: "q", ts: medT + 5 * D + 1, estado: "fixture" };
  const antesJusto = { id: "a", ts: med - 5 * D, estado: "played" };
  const antesPasado = { id: "b", ts: med - 5 * D - 1, estado: "played" };
  assert.equal(R.tipoPartido(justo, [...grueso(), justo]), null);
  assert.equal(R.tipoPartido(pasado, [...grueso(), pasado]), "aplazado");
  assert.equal(R.tipoPartido(antesJusto, [...grueso(), antesJusto]), null);
  assert.equal(R.tipoPartido(antesPasado, [...grueso(), antesPasado]), "adelantado");
});

test("bloque de jornada: sin ningún partido con fecha todo es principal", () => {
  const ps = [{ id: "1", estado: "fixture" }, { id: "2", estado: "fixture" }];
  assert.deepEqual(R.bloqueJornada(ps), { principal: ps, adelantados: [], aplazados: [] });
  assert.deepEqual(R.bloqueJornada([]), { principal: [], adelantados: [], aplazados: [] });
});

test("jornada acabada: un aplazado la deja abierta, un cancelado no, y sin partidos jugados nunca", () => {
  const jugados = grueso("played");
  assert.equal(R.jornadaAcabada([...jugados, p(20, "postponed")]), false);
  assert.equal(R.jornadaAcabada([...jugados, p(20, "cancelled")]), true);
  assert.equal(R.jornadaAcabada([...jugados, p(20, "canceled")]), true);
  assert.equal(R.jornadaAcabada([p(0, "cancelled")]), false);
  assert.equal(R.jornadaAcabada([]), false);
});

test("jornada en juego: un aplazado o un adelantado sueltos no la mantienen en juego", () => {
  const adelantado = p(-9, "played");
  const aplazado = p(20, "postponed");
  assert.equal(R.jornadaEnJuego([adelantado, ...grueso("fixture"), aplazado]), false);
  assert.equal(R.jornadaEnJuego([adelantado, ...grueso("played"), aplazado]), false);
  const medio = grueso("played"); medio[8] = p(2.2, "live");
  assert.equal(R.jornadaEnJuego([adelantado, ...medio, aplazado]), true);
});

test("jornada adelantada con una sola viva: se atiende hasta que empieza su bloque principal", () => {
  const adel = p(-9, "fixture");
  const cal = { 23: { partidos: [adel, ...grueso("fixture")] } };
  const ahora = adel.ts - 2 * D;     // el adelantado empieza en 2 días (dentro de los 4 de margen)
  const vivas = R.jornadasVivas(cal, 22, ahora);
  assert.deepEqual(vivas.map(v => v.numero), [23]);
  assert.equal(vivas[0].adelantada, true);
  assert.deepEqual(R.jornadasAdelantadas(cal, 22, ahora).map(v => v.numero), [23]);
  // Ya ha empezado el bloque principal: deja de ser «adelantada» (pasa a ser la actual).
  const tarde = base + 0.05 * D;
  assert.deepEqual(R.jornadasAdelantadas(cal, 22, tarde), []);
  // La que Mister da como actual nunca se repite en las vivas.
  assert.deepEqual(R.jornadasVivas(cal, 23, ahora), []);
});

test("jornadas vivas: un aplazado suelto no revive una jornada jugada hace días", () => {
  const cal = { 14: { partidos: [...grueso("played"), p(30, "postponed")] } };
  assert.deepEqual(R.jornadasVivas(cal, 15, base + 5 * D), []);
});

test("jornadas vivas: lejana o sin fechas, no", () => {
  const lejana = { 30: { partidos: grueso("fixture").map(x => ({ ...x, ts: x.ts + 60 * D })) } };
  const sinFechas = { 31: { partidos: [{ id: "1", estado: "fixture" }] } };
  assert.deepEqual(R.jornadasVivas({ ...lejana, ...sinFechas }, 15, base), []);
});

test("inicio de jornada con adelantados y aplazados sin fecha: no revienta y no cuenta los cancelados", () => {
  assert.deepEqual(R.iniciosJornada([]), []);
  const ini = R.iniciosJornada([p(-9), ...grueso(), p(20, "postponed"), { id: "z", estado: "fixture" }]);
  assert.deepEqual(ini, [base - 9 * D, base]);
  assert.deepEqual(R.iniciosJornada([p(-9, "cancelled"), ...grueso()]), [base]);
});

// ---------- Cierre de premios del árbitro ----------

// Base de datos en memoria: aplica los batch y entiende where("cerrada","==",x).
function dbMemoria(inicial) {
  const docs = new Map(Object.entries(inicial));
  let auto = 0;
  const versiones = new Map(), version = ruta => versiones.get(ruta) || 0;
  const instantanea = (ruta) => ({ updateTime: version(ruta), id: ruta.split("/").pop(), ref: { ruta }, exists: docs.has(ruta), data: () => docs.get(ruta) });
  const ref = ruta => ({ ruta, get: async () => instantanea(ruta), doc: id => ref(`${ruta}/${id || "auto" + ++auto}`),
    where: (campo, _op, valor) => ({ get: async () => ({ docs: [...docs.keys()].filter(k => k.startsWith(ruta + "/") && k.split("/").length === ruta.split("/").length + 1 && docs.get(k)[campo] === valor).map(instantanea) }) }) });
  return {
    docs, doc: ref, collection: ref,
    batch: () => { const cola = []; return { set: (r, d, o) => cola.push([r.ruta, d, o]), update: (r, d, pre) => cola.push([r.ruta, d, { merge: true, ...pre }]), delete: r => cola.push([r.ruta, null]),
      commit: async () => {
        // Como Firestore: si un documento cambió desde que se leyó, falla el lote entero sin escribir nada.
        if (cola.some(([ruta, , o]) => o?.lastUpdateTime !== undefined && o.lastUpdateTime !== version(ruta))) throw Object.assign(new Error("FAILED_PRECONDITION"), { code: 9 });
        for (const [ruta, d, o] of cola) { versiones.set(ruta, version(ruta) + 1); if (d === null) docs.delete(ruta); else docs.set(ruta, o?.merge ? { ...(docs.get(ruta) || {}), ...d } : d); } } }; }
  };
}

// Con un solo titular de once, los 10 huecos restan HUECO_VACIO cada uno: se suma para comparar los puntos del jugador.
const huecos = 10 * R.HUECO_VACIO;
const jugador = (id, pts, estado = "played") => ({ id, pts, jugado: true, pos: 2, equipo: 1 });
// Dos miembros con un solo titular cada uno: Ana saca 8 y Beto 3.
const al = (id) => ({ formacion: "4-4-2", titulares: [id], banquillo: [], capitan: null, posiciones: { [id]: 2 }, equipos: { [id]: 1 }, plantilla: [id], cero: false, valor: id === "1" ? 9e6 : 4e6 });
function escenario(partidos, extraMister = {}) {
  const alin = { Ana: al("1"), Beto: al("2") };
  return dbMemoria({
    "juegoJornadas/10": { numero: 10, cerrada: false, alineaciones: alin, fijas: alin },
    "jornadas/10": { numero: 10, estado: "finished", actualizado: now, partidos, ...extraMister }
  });
}
const partidoJugado = { id: "m1", ts: base, estado: "played", local: 1, visitante: 2, jugadores: { local: [jugador("1", 8), jugador("2", 3)] } };
const s = () => ({ config: { ...R.CONFIG_INICIAL, desdeJornada: 1 }, miembros: new Set(["Ana", "Beto"]), poolById: { 1: { v: 9e6, n: "Uno", pos: 2 }, 2: { v: 4e6, n: "Dos", pos: 2 } }, ajuste: {},
  fichajes: { 1: { dueno: "Ana" }, 2: { dueno: "Beto" } }, equipos: { Ana: { inicio: true }, Beto: { inicio: true } } });
const movs = db => [...db.docs.entries()].filter(([k]) => k.startsWith("juegoMovs/")).map(([, v]) => v);
const premios = db => movs(db).filter(m => m.tipo === "premio");

test("cierre: con todos los partidos jugados se cierra y paga un premio a cada uno", async () => {
  const db = escenario([partidoJugado]);
  await puntuarJornadas(db, s());
  assert.equal(db.docs.get("juegoJornadas/10").cerrada, true);
  assert.equal(premios(db).length, 2);
  const ana = premios(db).find(m => m.member === "Ana"), beto = premios(db).find(m => m.member === "Beto");
  assert.ok(ana.cantidad > beto.cantidad, "el primero cobra más que el segundo");
  assert.equal(db.docs.get("juegoJornadas/10").puntos.Ana, 8 + huecos);
});

test("cierre: con un aplazado sin jugar la jornada sigue abierta y no se paga nada", async () => {
  const aplazado = { id: "m2", ts: base + 30 * D, estado: "postponed", local: 3, visitante: 4, jugadores: {} };
  const db = escenario([partidoJugado, aplazado]);
  await puntuarJornadas(db, s());
  assert.equal(db.docs.get("juegoJornadas/10").cerrada, false);
  assert.equal(movs(db).length, 0);
  assert.equal(db.docs.get("juegoJornadas/10").puntos.Ana, 8 + huecos, "pero los puntos sí se actualizan");
});

test("cierre: un partido cancelado oficialmente no impide cerrar", async () => {
  const cancelado = { id: "m2", ts: base + 30 * D, estado: "cancelled", local: 3, visitante: 4, jugadores: {} };
  const db = escenario([partidoJugado, cancelado]);
  await puntuarJornadas(db, s());
  assert.equal(db.docs.get("juegoJornadas/10").cerrada, true);
  assert.equal(premios(db).length, 2);
});

test("cierre: no se cobra dos veces aunque el árbitro pase otra vez", async () => {
  const db = escenario([partidoJugado]);
  await puntuarJornadas(db, s());
  const n = movs(db).length;
  await puntuarJornadas(db, s());
  await puntuarJornadas(db, s());
  assert.equal(movs(db).length, n);
  assert.equal(premios(db).length, 2);
});

test("cierre: quien empezó con saldo negativo conserva su puesto y no cobra; los demás, igual", async () => {
  const db = escenario([partidoJugado]);
  const jj = db.docs.get("juegoJornadas/10");
  const fijas = { ...jj.fijas, Ana: { ...jj.fijas.Ana, cero: true } };   // 0 puntos: queda por delante de Beto, que resta por los huecos
  db.docs.set("juegoJornadas/10", { ...jj, alineaciones: fijas, fijas });
  await puntuarJornadas(db, s());
  const { premios: p, puntos } = db.docs.get("juegoJornadas/10");
  assert.equal(puntos.Ana, 0);
  assert.deepEqual([p.Ana.puesto, p.Ana.total, p.Ana.ideal], [1, 0, 0]);
  assert.ok(puntos.Beto < 0 && p.Beto.total === R.CONFIG_INICIAL.premio1 - R.CONFIG_INICIAL.premioPaso, "puntos negativos con saldo positivo: cobra su puesto");
  assert.deepEqual(premios(db).map(m => m.member), ["Beto"]);
});

test("premios: en negativo tampoco se cobra el once ideal", () => {
  const p = R.premiosJornada({ Ana: 0, Beto: 5 }, { Ana: 3, Beto: 1 }, {}, {}, { Ana: true });
  assert.deepEqual([p.Ana.puesto, p.Ana.total, p.Ana.idealN], [2, 0, 0]);
  assert.equal(p.Beto.total, R.CONFIG_INICIAL.premio1 + R.CONFIG_INICIAL.premioIdeal);
});

test("cierre: dos pasadas a la vez pagan una sola vez", async () => {
  const db = escenario([partidoJugado]);
  await Promise.all([puntuarJornadas(db, s()), puntuarJornadas(db, s())]);
  assert.equal(db.docs.get("juegoJornadas/10").cerrada, true);
  assert.equal(premios(db).length, 2);
  assert.equal([...db.docs.values()].filter(e => e.tipo === "jornada").length, 1, "un solo anuncio");
});

test("cierre: una pasada atrasada no vuelve a abrir una jornada ya cerrada", async () => {
  const db = escenario([partidoJugado]);
  // La pasada lenta leyó la jornada cuando Mister aún no la había cerrado; entretanto otra la cierra y paga.
  const lento = { ...db, doc: ruta => ruta !== "jornadas/10" ? db.doc(ruta) : { get: async () => {
    const viejo = { ...db.docs.get(ruta), estado: "live" };
    await puntuarJornadas(db, s());
    return { exists: true, data: () => viejo };
  } } };
  await puntuarJornadas(lento, s());
  assert.equal(db.docs.get("juegoJornadas/10").cerrada, true);
  await puntuarJornadas(db, s());
  assert.equal(premios(db).length, 2);
});

test("cierre: si Mister aún no ha cerrado su jornada, no se cierra la nuestra", async () => {
  const db = escenario([partidoJugado], { estado: "live" });
  await puntuarJornadas(db, s());
  assert.equal(db.docs.get("juegoJornadas/10").cerrada, false);
  assert.equal(movs(db).length, 0);
});

test("cierre: un aplazado que se juega después cierra la jornada una sola vez", async () => {
  const aplazado = { id: "m2", ts: base + 30 * D, estado: "postponed", local: 3, visitante: 4, jugadores: {} };
  const db = escenario([partidoJugado, aplazado]);
  await puntuarJornadas(db, s());
  assert.equal(movs(db).length, 0);
  db.docs.set("jornadas/10", { ...db.docs.get("jornadas/10"), partidos: [partidoJugado, { ...aplazado, estado: "played" }] });
  await puntuarJornadas(db, s());
  await puntuarJornadas(db, s());
  assert.equal(db.docs.get("juegoJornadas/10").cerrada, true);
  assert.equal(premios(db).length, 2);
});

// ---------- Todas las ligas cierran a la vez: 14 h después del último saque, con cronistas, SofaScore y MPR listos ----------

test("solo MPR: solo si ninguna otra fuente cuenta", () => {
  assert.equal(R.soloMpr(R.pesosDe({ puntuacion: { mpr: 100 } })), true);
  assert.equal(R.soloMpr(R.pesosDe({ puntuacion: { mpr: 50, as: 50 } })), false);
  for (const nada of [R.pesosDe({}), { grupos: [] }, null, undefined]) assert.equal(R.soloMpr(nada), false);
});

test("MPR completo: todos los partidos jugados con su lectura de ESPN terminada y emparejada", () => {
  const ps = [{ id: "a", estado: "played" }, { id: "b", estado: "played" }, { id: "c", estado: "cancelled" }];
  const doc = { partidos: { e1: { mister: "a", estado: "post", emparejados: 30 }, e2: { mister: "b", estado: "post", emparejados: 28 } } };
  assert.equal(R.mprCompleto(ps, doc), true);
  assert.equal(R.mprCompleto(ps, { partidos: { e1: doc.partidos.e1 } }), false, "falta un partido");
  assert.equal(R.mprCompleto(ps, { partidos: { ...doc.partidos, e2: { mister: "b", estado: "in", emparejados: 28 } } }), false, "aún en juego en ESPN");
  assert.equal(R.mprCompleto(ps, { partidos: { ...doc.partidos, e2: { mister: "b", estado: "post", emparejados: 0 } } }), false, "sin jugadores emparejados");
  assert.equal(R.mprCompleto(ps, null), false);
  assert.equal(R.mprCompleto([], doc), false);
});

const HOY = now;
const ultimoHace = h => ({ ...partidoJugado, ts: HOY - h * H });
const mprListo = (h) => ({ "mpr/c10": { partidos: { e1: { mister: "m1", estado: "post", emparejados: 30 } } } });
function escenarioMpr(partidos, extra = {}, puntuacion) {
  const db = escenario(partidos);
  for (const [k, v] of Object.entries(extra)) db.docs.set(k, v);
  return { db, st: () => ({ ...s(), config: { ...s().config, puntuacion } }) };
}
const SOLO_MPR = { grupos: [{ peso: 100, fuentes: { mpr: 100 } }] };
const MIXTA = { grupos: [{ peso: 50, fuentes: { mpr: 100 } }, { peso: 50, fuentes: { sofascore: 100 } }] };

const NOTAS_LISTAS = { "notas/j10": { completa: true, jugadores: {} } };
const cierra = async (horas, extra, puntuacion) => {
  const { db, st } = escenarioMpr([ultimoHace(horas)], extra, puntuacion);
  await puntuarJornadas(db, st());
  assert.equal(premios(db).length, db.docs.get("juegoJornadas/10").cerrada ? 2 : 0);
  return db.docs.get("juegoJornadas/10").cerrada;
};

test("cierre común: las ligas de cualquier fórmula cierran en el mismo momento", async () => {
  const todo = { ...mprListo(), ...NOTAS_LISTAS };
  const casos = [[13, todo, false], [15, todo, true], [30, mprListo(), false], [30, NOTAS_LISTAS, false], [71, {}, false], [73, {}, true]];
  for (const formula of [undefined, SOLO_MPR, MIXTA]) for (const [horas, extra, esperado] of casos)
    assert.equal(await cierra(horas, extra, formula), esperado, `${horas} h, ${Object.keys(extra)}`);
});

test("notas completas: basta con FutbolFantasy o con Mister", () => {
  const ff = (...ps) => ({ partidos: Object.fromEntries(ps.map((p, i) => [i, p])) }), bien = { terminado: true, completo: true };
  assert.equal(notasCompletas(ff(bien, bien), null), true);
  assert.equal(notasCompletas(ff(bien, { terminado: true, completo: false }), { completa: false }), false);
  assert.equal(notasCompletas(ff(bien, { terminado: false, completo: true }), { completa: true }), true, "FutbolFantasy va con retraso");
  assert.equal(notasCompletas({ partidos: {} }, undefined), false);
});

test("liga solo MPR: paga con los puntos MPR aunque aún no estén copiados en las notas", async () => {
  const conPuntos = { "mpr/c10": { ...mprListo()["mpr/c10"], jugadores: { 1: { pts: { total: 2, eventos: 0 } }, 2: { pts: { total: 12, eventos: 0 } } } } };
  const { db, st } = escenarioMpr([ultimoHace(15)], { ...conPuntos, "notas/j10": { completa: true, jugadores: { 1: { marca: 6 }, 2: { marca: 6 } } } }, SOLO_MPR);
  await puntuarJornadas(db, st());
  const j = db.docs.get("juegoJornadas/10");
  assert.equal(j.cerrada, true);
  assert.deepEqual(j.puntos, { Ana: 2 + huecos, Beto: 12 + huecos });
  assert.equal(j.premios.Beto.puesto, 1);
});

test("general: la jornada anterior cuenta hasta que se cierra; la actual y las adelantadas, no", () => {
  const abiertas = [{ id: "17", cerrada: false, puntos: { Ana: 40, Beto: -3 } }, { id: "12", cerrada: false, puntos: { Ana: 5 } },
    { id: "18", cerrada: false, puntos: { Ana: 9 } }, { id: "23", cerrada: false, puntos: { Ana: 7 } }];
  assert.deepEqual(pendientesDeCierre(abiertas, 18), { numeros: [12, 17], puntos: { Ana: 45, Beto: -3 } });
  assert.deepEqual(pendientesDeCierre([{ ...abiertas[0], cerrada: true }], 18).puntos, {}, "cerrada ya está en el total");
  assert.deepEqual(pendientesDeCierre(undefined, 18), { numeros: [], puntos: {} });
});

test("notas: si FutbolFantasy no responde, se guardan las de Mister y la jornada queda completa", async () => {
  const db = dbMemoria({ "jornadas/10": { numero: 10, partidos: [partidoJugado] }, "fuentes/j10": { completa: true, partidos: ["m1"], jugadores: { 1: { as: 6, marca: 6, md: 10, sofascore: 7 } } } });
  const conSet = { ...db, doc: r => ({ ...db.doc(r), set: async d => { db.docs.set(r, d); } }) };
  const antes = globalThis.fetch;
  globalThis.fetch = async () => { throw new Error("sin red"); };
  try { await actualizarNotas(conSet, [10]); } finally { globalThis.fetch = antes; }
  const n = db.docs.get("notas/j10");
  assert.equal(n.completa, true);
  assert.equal(n.jugadores[1].md, 10);
});

test("puntos pagados: al cerrar se guardan y una corrección posterior ya no los cambia", async () => {
  const db = escenario([partidoJugado]);
  await puntuarJornadas(db, s());
  const jj = db.docs.get("juegoJornadas/10");
  assert.deepEqual(jj.jugadores, { 1: 8, 2: 3 });
  const corregidos = { 1: { pts: 5, jugado: true, provisional: true }, 9: { pts: 0, jugado: false } };
  assert.deepEqual(R.conPagados(corregidos, jj), { 1: { pts: 8, jugado: true, provisional: false }, 9: corregidos[9] });
  for (const otra of [null, { cerrada: false, jugadores: { 1: 8 } }, { cerrada: true }]) assert.equal(R.conPagados(corregidos, otra), corregidos);
});

test("repaso de una jornada pasada: cuadra recién cerrada y detecta cada diferencia", async () => {
  const db = escenario([partidoJugado]);
  await puntuarJornadas(db, s());
  const { config } = s(), datos = await puntosJornada(db, { config }, 10);
  const jj = db.docs.get("juegoJornadas/10"), pagos = premios(db), equipos = Object.fromEntries(Object.entries(jj.puntos).map(([m, total]) => [m, { total }]));
  const base = { config, jj, datos, pagos, cerradas: [jj], equipos };
  const r = revisarJornada(base);
  assert.deepEqual([r.equipos, conDiferencias(r)], [2, false], JSON.stringify(r));
  const cambia = (que, esperado) => assert.equal(revisarJornada({ ...base, ...que })[esperado], 1, esperado);
  cambia({ pagos: pagos.slice(1) }, "sinPagar");
  cambia({ pagos: [...pagos, pagos[0]] }, "pagosDobles");
  cambia({ pagos: [{ ...pagos[0], cantidad: 1 }, pagos[1]] }, "pagosDistintos");
  cambia({ equipos: { ...equipos, Ana: { total: 999 } } }, "generalMal");
  cambia({ datos: { ...datos, pts: { ...datos.pts, 1: { ...datos.pts[1], pts: 5 } } } }, "puntosDistintos");
  cambia({ datos: { ...datos, pts: { ...datos.pts, 1: { ...datos.pts[1], pts: 5 } } } }, "jugadoresDistintos");
  cambia({ jj: { ...jj, premios: { ...jj.premios, Ana: { ...jj.premios.Ana, total: 1 } } } }, "premiosMal");
});

test("campeón: solo con la jornada 38 cerrada y nada pendiente; desempata el valor", () => {
  const filas = [{ m: "a", total: 50, valor: 1 }, { m: "b", total: 50, valor: 2 }];
  assert.equal(campeonDe({ hasta: 37 }, [], filas), null);
  assert.equal(campeonDe(null, [], filas), null);
  assert.equal(campeonDe({ hasta: 38 }, [21], filas), null);
  assert.equal(campeonDe({ hasta: 38 }, [], filas).m, "b");
});
