// Pruebas de la puntuación: fórmula de cada liga (pesosDe, pesoFuentes, aplicarMezcla), AS de Mister (asDeMister)
// y once ideal (onceIdeal) con los puntos de la liga. Sin base de datos ni red.
import { test } from "node:test";
import assert from "node:assert/strict";
import { aplicarMezcla, cierrePermitido, onceIdeal, pesoFuentes, pesosDe, puntuar } from "../../shared/reglas.js";
import { asDeMister, sinCalificar } from "../notas/emparejar.mjs";
import { pendienteDe } from "../../src/lib/partidos/pendiente.js";
import { completoEstable, guardarParejas, resumenCompleto, tocaLeer } from "../notas.mjs";
import { aplicarFuentes } from "../notas/fuentesMister.mjs";

const POR_DEFECTO = pesosDe({});
const jugado = (pts, extra = {}) => ({ pts, jugado: true, acabado: true, empezado: true, ...extra });
const notas4 = (marca, as, md, sofascore) => ({ marca, as, md, sofascore });

// ---------- pesosDe y pesoFuentes ----------
test("pesosDe: sin configurar sale 50 % cronistas + 50 % SofaScore", () => {
  assert.deepEqual(POR_DEFECTO.grupos.map(g => g.peso), [50, 50]);
  assert.deepEqual(POR_DEFECTO.grupos[1].fuentes, { sofascore: 100 });
});

test("pesosDe: el formato antiguo (pesos sueltos) pasa a un grupo por fuente", () => {
  const e = pesosDe({ puntuacion: { marca: 60, sofascore: 40, as: 0 } });
  assert.deepEqual(e.grupos, [{ peso: 60, fuentes: { marca: 100 } }, { peso: 40, fuentes: { sofascore: 100 } }]);
});

test("pesosDe: descarta grupos y fuentes sin peso o desconocidas; si no queda nada, la de serie", () => {
  const e = pesosDe({ puntuacion: { grupos: [{ peso: 0, fuentes: { marca: 100 } }, { peso: 100, fuentes: { marca: 50, inventada: 50, as: 0 } }] } });
  assert.deepEqual(e.grupos, [{ peso: 100, fuentes: { marca: 50 } }]);
  assert.deepEqual(pesosDe({ puntuacion: { grupos: [{ peso: 0, fuentes: {} }] } }), POR_DEFECTO);
});

test("pesoFuentes: la fórmula de serie reparte 17 / 16,5 / 16,5 / 50 y suma 100", () => {
  const p = pesoFuentes(POR_DEFECTO);
  assert.deepEqual(p, { marca: 17, as: 16.5, md: 16.5, sofascore: 50 });
  assert.equal(Object.values(p).reduce((a, b) => a + b, 0), 100);
});

// ---------- aplicarMezcla ----------
test("mezcla: con las 4 notas aplica los pesos y guarda los puntos de Mister", () => {
  const r = aplicarMezcla({ 1: jugado(5) }, { 1: notas4(6, 6, 6, 8) }, POR_DEFECTO)[1];
  assert.equal(r.pts, 7); // 50 % × 6 + 50 % × 8
  assert.equal(r.mister, 5);
  assert.equal(r.provisional, false);
  assert.deepEqual(r.fuentes, notas4(6, 6, 6, 8));
});

test("mezcla: redondea a entero como Mister (7,665 → 8)", () => {
  assert.equal(aplicarMezcla({ 1: jugado(0) }, { 1: notas4(7, 8, 7, 8) }, POR_DEFECTO)[1].pts, 8);
});

test("mezcla: solo cronistas o solo SofaScore ignoran la otra fuente", () => {
  const n = { 1: notas4(4, 4, 4, 10) };
  assert.equal(aplicarMezcla({ 1: jugado(0) }, n, { grupos: [{ peso: 100, fuentes: { marca: 34, as: 33, md: 33 } }] })[1].pts, 4);
  assert.equal(aplicarMezcla({ 1: jugado(0) }, n, { grupos: [{ peso: 100, fuentes: { sofascore: 100 } }] })[1].pts, 10);
});

test("mezcla: si falta un grupo entero se reparte entre los demás y queda provisional", () => {
  const r = aplicarMezcla({ 1: jugado(0) }, { 1: { sofascore: 9 } }, POR_DEFECTO)[1];
  assert.equal(r.pts, 9);
  assert.equal(r.provisional, true);
});

test("mezcla: negativos (expulsión) y notas en texto no rompen nada", () => {
  assert.equal(aplicarMezcla({ 1: jugado(0) }, { 1: notas4(-2, -2, -2, -4) }, POR_DEFECTO)[1].pts, -3);
  const raro = aplicarMezcla({ 1: jugado(3) }, { 1: { marca: "x", as: null, md: undefined, sofascore: 6 } }, POR_DEFECTO)[1];
  assert.equal(raro.pts, 6);
  assert.ok(Number.isFinite(raro.pts));
});

test("mezcla: sin notas publicadas (todo a 0) se queda con los puntos de Mister, provisionales", () => {
  for (const notas of [notas4(0, 0, 0, 0), {}, undefined]) {
    const r = aplicarMezcla({ 1: jugado(8) }, { 1: notas }, POR_DEFECTO)[1];
    assert.equal(r.pts, 8);
    assert.equal(r.provisional, true);
    assert.deepEqual(r.fuentes, {});
  }
});

test("mezcla: un 0 de verdad cuenta como 0, no como falta de nota", () => {
  const soloMpr = { grupos: [{ peso: 100, fuentes: { mpr: 100 } }] };
  assert.equal(aplicarMezcla({ 1: jugado(7) }, { 1: { mpr: 0 } }, soloMpr)[1].pts, 0);
  assert.equal(aplicarMezcla({ 1: jugado(7) }, { 1: { ...notas4(0, 0, 0, 0), mpr: 0 } }, soloMpr)[1].pts, 0);
  const suplente = aplicarMezcla({ 1: jugado(3) }, { 1: { sofascore: 0, sc: ["marca", "as", "md"] } }, POR_DEFECTO)[1];
  assert.equal(suplente.pts, 0);
  assert.equal(suplente.provisional, false);
  // Sin publicar y con MPR: la liga de siempre sigue con los puntos de Mister.
  assert.equal(aplicarMezcla({ 1: jugado(8) }, { 1: { ...notas4(0, 0, 0, 0), mpr: 5 } }, POR_DEFECTO)[1].pts, 8);
});

test("mezcla: en una liga solo de MPR, quien no tiene MPR puntúa con las cuatro de Mister al 25 %", () => {
  const solo = pesosDe({ puntuacion: { mpr: 100 } }), mixta = pesosDe({ puntuacion: { mpr: 50, as: 50 } });
  const con = (notas, esquema = solo, d = jugado(9)) => aplicarMezcla({ 1: d }, { 1: notas }, esquema)[1];
  const r = con(notas4(2, 6, 6, 10));
  assert.deepEqual([r.pts, r.reserva, r.provisional], [6, true, true]);
  assert.equal(con({ sofascore: 4, as: 6, sc: ["marca", "md"] }).pts, 5, "sin calificar no cuenta");
  assert.deepEqual([con({ ...notas4(2, 6, 6, 10), mpr: 0 }).pts, con({ ...notas4(2, 6, 6, 10), mpr: 0 }).reserva], [0, undefined], "con MPR, solo el MPR");
  assert.equal(con(undefined).pts, 9, "sin ninguna nota, los puntos de Mister");
  assert.deepEqual([con(notas4(2, 6, 6, 10), mixta).pts, con(notas4(2, 6, 6, 10), mixta).reserva], [6, undefined], "en una mezcla cuentan las demás fuentes");
});

test("mezcla: en directo vale la nota en vivo de SofaScore hasta que FutbolFantasy publique la suya", () => {
  const vivo = { 1: { pts: 4, jugado: true, acabado: false, empezado: true, vivo: true, sofa: 6 } };
  const r = aplicarMezcla(vivo, {}, POR_DEFECTO)[1];
  assert.equal(r.pts, 6);
  assert.equal(r.provisional, true);
  // Ya publicada la de SofaScore: manda esa, no la del directo.
  assert.equal(aplicarMezcla(vivo, { 1: notas4(8, 8, 8, 10) }, POR_DEFECTO)[1].pts, 9);
});

test("mezcla: el que no ha jugado pasa tal cual", () => {
  const d = { pts: 0, jugado: false };
  assert.deepEqual(aplicarMezcla({ 1: d }, { 1: notas4(9, 9, 9, 9) }, POR_DEFECTO)[1], d);
});

// ---------- asDeMister ----------
// Datos reales de la J15 (FutbolFantasy): marca, as (Biwenger), md, sofascore, mixto y mixto2 + puntos de los eventos (ev) en Mister.
const J15 = {
  abde: [{ marca: 16, as: 10, md: 16, sofascore: 17, mixto: 15, mixto2: 16 }, 6],
  vargas: [{ marca: 18, as: 10, md: 18, sofascore: 19, mixto: 18, mixto2: 19 }, 8],
  fofana: [{ marca: 10, as: 10, md: 10, sofascore: 12, mixto: 11, mixto2: 11 }, 4],
  sucic: [{ marca: 6, as: 6, md: 10, sofascore: 12, mixto: 10, mixto2: 10 }, 4],
  suazo: [{ marca: 11, as: 11, md: 11, sofascore: 15, mixto: 12, mixto2: 13 }, 5],
  romero: [{ marca: 9, as: 6, md: 9, sofascore: 8, mixto: 9, mixto2: 9 }, 3]
};
const asDe = k => asDeMister(...J15[k]).as;

test("asDeMister: primero la base válida (−2, 0, 2, 6, 10, 14) y luego los eventos", () => {
  assert.equal(asDe("abde"), 16);   // Biwenger 10 = base 10 sin goles (10 − 6 = 4 no es base): 10 + 6
  assert.equal(asDe("suazo"), 11);  // Biwenger 11 ya trae el gol: base 6 + 5
  assert.equal(asDe("romero"), 9);  // Biwenger 6 no trae el gol: base 6 + 3
});

test("asDeMister: si caben dos lecturas decide la crónica de Marca (la más cercana a su nota)", () => {
  assert.equal(asDe("vargas"), 18); // Marca 18: base 10 + 8, no base 2 + 8 (que sería 10); nunca 17
  assert.equal(asDe("fofana"), 10); // Marca 10: Biwenger ya trae el gol (base 6 + 4)
  assert.equal(asDe("sucic"), 6);   // Marca 6: Biwenger ya trae el gol (base 2 + 4)
  // Isco J16: 2 picas (6) + gol (4) = 10 en Mister; los «Mixto» de FutbolFantasy (14) no cuentan como guía.
  assert.equal(asDeMister({ marca: 10, as: 10, md: 14, sofascore: 14, mixto: 14, mixto2: 14 }, 4).as, 10);
});

test("asDeMister: no guarda los mixtos y sin eventos o con un valor imposible deja la nota como viene", () => {
  assert.deepEqual(Object.keys(asDeMister(...J15.abde)).sort(), ["as", "marca", "md", "sofascore"]);
  assert.equal(asDeMister({ marca: 6, as: 6, md: 6, sofascore: 4 }, 0).as, 6);
  assert.equal(asDeMister({ marca: 6, as: 9, md: 6, sofascore: 4 }, 0).as, 9);
  assert.equal(asDeMister({ marca: 6, as: 6, md: 6, sofascore: 4 }).as, 6);
  assert.deepEqual(asDeMister({ as: 6 }, 0), { as: 6 });
});

test("asDeMister: tarjetas: doble amarilla (−3) y roja (−6) sobre una base de 2 picas", () => {
  assert.equal(asDeMister({ marca: 3, as: 6, md: 3, sofascore: 2 }, -3).as, 3);
  assert.equal(asDeMister({ marca: 0, as: 6, md: 0, sofascore: 0 }, -6).as, 0);
});

// ---------- onceIdeal ----------
// Plantilla mínima para 4-4-2 y más: 2 porteros, 5 defensas, 5 medios y 3 delanteros que han jugado.
function plantilla(extra = {}) {
  const p = {};
  const poner = (pre, pos, n) => { for (let i = 0; i < n; i++) p[pre + i] = { pts: 5, pos, jugado: true }; };
  poner("g", 1, 2); poner("d", 2, 5); poner("m", 3, 5); poner("l", 4, 3);
  return { ...p, ...extra };
}

test("once ideal: sin 11 jugadores con puesto no hay once", () => {
  assert.equal(onceIdeal({}), null);
  const diez = Object.fromEntries(Object.entries(plantilla()).filter(([id]) => id !== "g1" && id !== "l2" && id !== "m4" && id !== "d4").slice(0, 9));
  assert.equal(onceIdeal(diez), null);
  assert.equal(onceIdeal(plantilla({ g0: { pts: 5, pos: 0, jugado: true }, g1: { pts: 5, pos: 1, jugado: false } })), null);
});

test("once ideal: puntos ausentes o raros cuentan como 0 y no dan NaN", () => {
  const o = onceIdeal(plantilla({ l0: { pos: 4, jugado: true }, l1: { pts: "x", pos: 4, jugado: true } }));
  assert.ok(Number.isFinite(o.total));
  assert.equal(o.jugadores.length, 11);
});

test("once ideal: el mejor portero y un once siempre de 11 en una formación permitida", () => {
  const o = onceIdeal(plantilla({ g1: { pts: 12, pos: 1, jugado: true } }));
  assert.equal(o.jugadores.length, 11);
  assert.equal(o.jugadores.filter(p => p.pos === 1).length, 1);
  assert.equal(o.jugadores.find(p => p.pos === 1).id, "g1");
});

test("once ideal: sale de la puntuación de la liga, no de la de Mister (cambia con la fórmula)", () => {
  const base = Object.fromEntries(Object.entries(plantilla()).map(([id, v]) => [id, jugado(1, { pos: v.pos })]));
  const notas = Object.fromEntries(Object.keys(base).map(id => [id, notas4(5, 5, 5, 5)]));
  notas.g0 = notas4(9, 9, 9, 3);
  notas.g1 = notas4(3, 3, 3, 9);
  const soloMarca = { grupos: [{ peso: 100, fuentes: { marca: 100 } }] };
  const soloSofa = { grupos: [{ peso: 100, fuentes: { sofascore: 100 } }] };
  const portero = esquema => onceIdeal(aplicarMezcla(base, notas, esquema)).jugadores.find(p => p.pos === 1).id;
  assert.equal(portero(soloMarca), "g0");
  assert.equal(portero(soloSofa), "g1");
});

// ---------- notas que cambian después de publicarse ----------
const MIN = 6e4, H = 36e5;

test("notas: un cambio en las notas guardadas se detecta; repetir lo mismo no", () => {
  const doc = { jugadores: {} };
  assert.equal(guardarParejas(doc, { 1: notas4(6, 6, 6, 9) }), true);
  assert.equal(guardarParejas(doc, { 1: notas4(6, 6, 6, 9) }), false);
  assert.equal(guardarParejas(doc, { 1: notas4(14, 6, 6, 9) }), true);
  assert.equal(doc.jugadores[1].marca, 14);
  // Todo a 0 = sin publicar: se borra y cuenta como cambio solo si había algo guardado.
  assert.equal(guardarParejas(doc, { 1: notas4(0, 0, 0, 0), 2: notas4(0, 0, 0, 0) }), true);
  assert.equal(doc.jugadores[1], undefined);
  assert.equal(guardarParejas(doc, { 2: notas4(0, 0, 0, 0) }), false);
});

test("notas: completo solo si las notas llevan una hora sin cambiar", () => {
  const ahora = 100 * H;
  assert.equal(completoEstable(true, { cambio: ahora - 10 * MIN }, ahora), false);
  assert.equal(completoEstable(true, { cambio: ahora - 61 * MIN }, ahora), true);
  assert.equal(completoEstable(true, {}, ahora), true);
  assert.equal(completoEstable(false, { cambio: ahora - 5 * H }, ahora), false);
});

test("notas: un partido completo se sigue revisando cada 2 h hasta 36 h después de leerlo la primera vez", () => {
  const ahora = 100 * H;
  const p = (extra = {}) => ({ terminado: true, completo: true, primera: ahora - 10 * H, leido: ahora - 3 * H, ...extra });
  assert.equal(tocaLeer(p(), ahora), true);
  assert.equal(tocaLeer(p({ leido: ahora - 1 * H }), ahora), false);
  assert.equal(tocaLeer(p({ primera: ahora - 40 * H }), ahora), false);
  assert.equal(tocaLeer(p({ terminado: false }), ahora), false);
});

test("notas: un partido sin completar se relee cada 20 min y a los 4 días se da por cerrado", () => {
  const ahora = 100 * H;
  const p = (extra = {}) => ({ terminado: true, completo: false, primera: ahora - 2 * H, leido: ahora - 30 * MIN, ...extra });
  assert.equal(tocaLeer(p(), ahora), true);
  assert.equal(tocaLeer(p({ leido: ahora - 5 * MIN }), ahora), false);
  const viejo = p({ primera: ahora - 5 * 24 * H });
  assert.equal(tocaLeer(viejo, ahora), false);
  assert.equal(viejo.completo, true);
});

test("cierre: unas 12 h después del último partido y con notas completas; a los 3 días, siempre", () => {
  const ult = 1000 * H;
  assert.equal(cierrePermitido(ult, true, ult + 3 * H), false);   // acaba de terminar: aún no
  assert.equal(cierrePermitido(ult, true, ult + 13 * H), false);  // menos de 12 h desde el final
  assert.equal(cierrePermitido(ult, true, ult + 14 * H), true);
  assert.equal(cierrePermitido(ult, false, ult + 20 * H), false); // notas aún cambiando o incompletas
  assert.equal(cierrePermitido(ult, undefined, ult + 71 * H), false);
  assert.equal(cierrePermitido(ult, false, ult + 72 * H), true);
});

test("alineación: cada hueco resta 4 y con el once entero vacío se puntúa 0 (reglas de Mister)", () => {
  const pts = { 1: jugado(8) };
  const un = puntuar({ formacion: "4-4-2", titulares: [1], banquillo: [], posiciones: { 1: 1 }, equipos: {} }, pts, { capitan: false });
  assert.equal(un.total, 8 - 40);
  const vacio = puntuar({ formacion: "4-4-2", titulares: [], banquillo: [], posiciones: {}, equipos: {} }, pts, { capitan: false });
  assert.equal(vacio.total, 0);
});

test("sin calificar: un cronista con 0 (más eventos) se ignora; una nota real no", () => {
  assert.deepEqual(sinCalificar({ marca: 0, as: 6, md: 0, sofascore: 4 }, 0), { as: 6, sofascore: 4, sc: ["marca", "md"] });
  // Con un gol de delantero (3), «sin calificar» llega como 3; un 0 suelto con eventos tampoco es una nota.
  assert.deepEqual(sinCalificar({ marca: 3, as: 9, md: 0, sofascore: 8 }, 3), { as: 9, sofascore: 8, sc: ["marca", "md"] });
  // Una roja sobre 2 picas da 0 de verdad (6 − 6).
  assert.deepEqual(sinCalificar({ marca: 0, as: 0, md: 0, sofascore: -3 }, -6).sc, undefined);
  const real = { marca: -2, as: 2, md: 6, sofascore: 0 };
  assert.equal(sinCalificar(real, 0), real);
});

test("sin calificar: un cronista con una nota imposible (FutbolFantasy rellena MD con SofaScore) se ignora", () => {
  // Dituro, portero sin eventos: MD = SofaScore = 8 no es una base de cronista (−2, 0, 2, 6, 10, 14).
  assert.deepEqual(sinCalificar({ marca: 2, as: 2, md: 8, sofascore: 8 }, 0), { marca: 2, as: 2, sofascore: 8, sc: ["md"] });
  // Con eventos la base sale de restarlos: MD 14 con un gol de medio (4) es base 10: nota real.
  assert.deepEqual(sinCalificar({ marca: 10, as: 10, md: 14, sofascore: 14 }, 4), { marca: 10, as: 10, md: 14, sofascore: 14 });
  // Y el mismo 14 con un gol de delantero (3) es base 11: no existe, no es nota.
  assert.deepEqual(sinCalificar({ marca: 9, as: 9, md: 14, sofascore: 14 }, 3).sc, ["md"]);
});

test("mezcla: un cronista sin calificar se ignora y la nota no queda provisional", () => {
  const n = { 1: { as: 6, sofascore: 4, sc: ["marca", "md"] } };
  const r = aplicarMezcla({ 1: jugado(2) }, n, POR_DEFECTO)[1];
  assert.equal(r.pts, 5); // cronistas = solo AS (6); 50 % × 6 + 50 % × 4
  assert.equal(r.provisional, false);
  assert.deepEqual(r.sc, ["marca", "md"]);
  // Los cuatro a partes iguales: la media de los que puntúan (6 y 4).
  const igual = { grupos: ["marca", "as", "md", "sofascore"].map(k => ({ peso: 25, fuentes: { [k]: 100 } })) };
  assert.equal(aplicarMezcla({ 1: jugado(2) }, n, igual)[1].pts, 5);
  // Todos los cronistas sin calificar: solo cuenta SofaScore.
  assert.equal(aplicarMezcla({ 1: jugado(2) }, { 1: { sofascore: 4, sc: ["marca", "as", "md"] } }, POR_DEFECTO)[1].pts, 4);
});

test("pendiente: «?» solo si su partido no ha empezado y la jornada sigue abierta", () => {
  const j = (extra = {}) => ({ porId: { 1: { eq: 10 }, 2: { eq: 20 }, 3: { eq: 30 } }, puntosEnVivo: {},
    actual: { partidos: [{ local: 10, visitante: 11, estado: "fixture" }, { local: 20, visitante: 21, estado: "played" }, { local: 40, visitante: 41, estado: "live" }] }, ...extra });
  assert.equal(pendienteDe(j(), 1), true);                                // su partido está por jugar
  assert.equal(pendienteDe(j(), 2), false);                               // partido ya jugado: sin puntos = «–»
  assert.equal(pendienteDe(j(), 3), false);                               // su equipo no juega esta jornada
  assert.equal(pendienteDe(j({ jornadaJuego: { cerrada: true } }), 1), false);
  assert.equal(pendienteDe({ porId: {}, puntosEnVivo: { 1: { eq: 10 } }, actual: j().actual }, 1), true);
});

test("notas: el partido no está completo mientras FutbolFantasy rellena a un cronista con la nota de SofaScore", () => {
  const placeholder = Object.fromEntries(Array.from({ length: 10 }, (_, i) => [i, { marca: 6, as: 6, md: 8, sofascore: 8 }])); // MD = 8: no es base
  assert.equal(resumenCompleto(placeholder).completo, false);
  const publicadas = Object.fromEntries(Array.from({ length: 10 }, (_, i) => [i, { marca: 6, as: 6, md: 10, sofascore: 8 }]));
  assert.equal(resumenCompleto(publicadas).completo, true);
  // Con un 10 % o menos de huecos legítimos (un sin calificar) sigue completo.
  assert.equal(resumenCompleto({ ...publicadas, 0: { marca: 6, as: 6, md: 8, sofascore: 8 } }).completo, true);
});

// ---- ciclo de amarillas ----
import { cicloAmarillas } from "../../src/lib/partidos/tarjetas.js";
const am = n => Array.from({ length: n }, () => ({ c: "yellow" }));

test("cicloAmarillas: la cuarta apercibe y la quinta sanciona", () => {
  const c4 = cicloAmarillas({ 1: am(1), 2: am(1), 3: am(1), 5: am(1) });
  assert.equal(c4.apercibido, true);
  assert.equal(c4.sancionado, false);
  const c5 = cicloAmarillas({ 1: am(1), 2: am(1), 3: am(1), 4: am(1), 5: am(1) });
  assert.equal(c5.sancionado, true);
  assert.equal(c5.apercibido, false);
});

test("cicloAmarillas: la doble amarilla no suma y el ciclo se reinicia", () => {
  const doble = cicloAmarillas({ 1: am(1), 2: [{ c: "yellow" }, { c: "second_yellow" }], 3: am(1) });
  assert.equal(doble.acum, 2);
  const seis = cicloAmarillas({ 1: am(1), 2: am(1), 3: am(1), 4: am(1), 5: am(1), 6: [] });
  assert.equal(seis.sancionado, false);
  assert.equal(seis.resto, 0);
});

// ---- notas por fuente de Mister ----
test("aplicarFuentes: las notas de Mister mandan sobre las de FutbolFantasy y dan el partido por completo", () => {
  const doc = { jugadores: { 340: { marca: 10, as: 14, md: 14, sofascore: 14 } }, partidos: { a: { mister: "39709", completo: false }, b: { mister: "5", completo: false } } };
  const mj = [{ id: "39709", jugadores: [{ id: "340", nombre: "x", ev: 4 }] }];
  const n = aplicarFuentes(doc, { jugadores: { 340: { as: 10, marca: 10, md: 14, sofascore: 15 }, 999: { as: 2, marca: 2, md: 2, sofascore: 2 } }, partidos: ["39709"] }, mj);
  assert.equal(n, 1);
  assert.deepEqual(doc.jugadores[340], { marca: 10, as: 10, md: 14, sofascore: 15 });
  assert.equal(doc.partidos.a.completo, true);
  assert.equal(doc.partidos.b.completo, false);
});

test("aplicarFuentes: un cronista sin calificar (puntos = solo eventos) queda como sin calificar", () => {
  const doc = { jugadores: {}, partidos: {} };
  aplicarFuentes(doc, { jugadores: { 7: { as: 4, marca: 10, md: 4, sofascore: 9 } }, partidos: [] }, [{ id: "1", jugadores: [{ id: "7", nombre: "y", ev: 4 }] }]);
  assert.deepEqual(doc.jugadores[7].sc, ["as", "md"]);
});
