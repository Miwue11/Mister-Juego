// Pruebas de las reglas del juego (shared/reglas.js): casos raros y datos manipulados.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as R from "../../shared/reglas.js";
import { enDirecto } from "../../src/lib/partidos/partidos.js";
import { subidaDeHoy } from "../../src/lib/subida.js";
import { hace } from "../../src/sections/mercado/orden.js";
import { avisoPuja, leerCifra } from "../../src/lib/puja.js";

const pos = { 1: 1, 2: 2, 3: 2, 4: 3, 5: 4, 6: 2, 7: 2, 8: 2 };
const posDe = id => pos[id] || 0;

test("códigos de liga: 6 caracteres del alfabeto y distintos", () => {
  const vistos = new Set();
  for (let i = 0; i < 2000; i++) {
    const c = R.nuevoCodigo();
    assert.match(c, /^[A-Z0-9]{6}$/);
    assert.ok([...c].every(x => R.ALFABETO.includes(x)));
    vistos.add(c);
  }
  assert.ok(vistos.size > 1990);
});

test("nombres: sin caracteres que rompan rutas", () => {
  assert.equal(R.limpiarNombre("  a/b.c#d$e[f]  "), "abcdef");
  assert.equal(R.limpiarNombre("x".repeat(40)).length, 18);
});

test("alineación manipulada: repetidos, ajenos, demasiados y capitán falso", () => {
  const a = R.sanearAlineacion({ formacion: "hack", titulares: [1, 1, 2, 3, 6, 7, 99], banquillo: [2, 4, 4, 5, 8, 99], capitan: 99 }, [1, 2, 3, 4, 5, 6, 7, 8], posDe);
  assert.equal(a.formacion, "4-4-2");
  assert.deepEqual(a.titulares, [1, 2, 3, 6, 7]);
  assert.deepEqual(a.banquillo, [4, 5, 8]);
  assert.equal(a.capitan, null);
  assert.equal(new Set([...a.titulares, ...a.banquillo]).size, a.titulares.length + a.banquillo.length);
});

test("validarAlineacion detecta repetidos y suplentes ajenos", () => {
  const plantilla = [1, 2, 3].map(id => ({ id, pos: posDe(id) }));
  assert.equal(R.validarAlineacion({ formacion: "4-4-2", titulares: [2, 2] }, plantilla), "Hay un jugador repetido");
  assert.equal(R.validarAlineacion({ formacion: "4-4-2", titulares: [1], banquillo: [77] }, plantilla), "Hay un suplente que no es tuyo");
  assert.equal(R.validarAlineacion({ formacion: "4-4-2", titulares: [1, 2], banquillo: [3] }, plantilla), null);
});

test("comodín: solo vale un cambio del mismo puesto de tu plantilla", () => {
  const fija = { titulares: [1, 2], banquillo: [3], plantilla: [1, 2, 3, 6], posiciones: { 1: 1, 2: 2, 3: 2, 6: 2 }, capitan: 2 };
  assert.deepEqual(R.alineacionValida({ titulares: [1, 3] }, fija).titulares, [1, 3]);
  assert.equal(R.alineacionValida({ titulares: [1, 3] }, fija).capitan, null);
  assert.deepEqual(R.alineacionValida({ titulares: [3, 6] }, fija).titulares, [1, 2], "dos cambios");
  assert.deepEqual(R.alineacionValida({ titulares: [1, 99] }, fija).titulares, [1, 2], "jugador ajeno");
  assert.deepEqual(R.alineacionValida({ titulares: [3, 2] }, fija).titulares, [1, 2], "otro puesto");
  assert.deepEqual(R.alineacionValida({ titulares: [1, 2, 3] }, fija).titulares, [1, 2], "uno de más");
  assert.deepEqual(R.alineacionValida(undefined, fija).titulares, [1, 2]);
});

test("comodín: vale cambiar a un titular que ya jugó por otro (también ya jugado) y puntúa el que entra", () => {
  const fija = { titulares: [1, 2], banquillo: [3], plantilla: [1, 2, 3], posiciones: { 1: 1, 2: 2, 3: 2 }, capitan: null };
  const al = R.alineacionValida({ titulares: [1, 3] }, fija);
  const pts = { 1: { pts: 4, jugado: true, acabado: true }, 2: { pts: 2, jugado: true, acabado: true }, 3: { pts: 9, jugado: true, acabado: true } };
  const r = R.puntuar(al, pts, { capitan: false });
  assert.deepEqual(r.detalle.map(d => [d.id, d.pts]), [[1, 4], [3, 9]]);
});

test("puntos: un titular repetido no puntúa dos veces tras sanear", () => {
  const al = R.sanearAlineacion({ formacion: "4-4-2", titulares: [2, 2, 2] }, [2], posDe);
  const r = R.puntuar(al, { 2: { pts: 10, jugado: true, acabado: true } }, { capitan: false });
  assert.equal(r.detalle.length, 1);
});

test("mezcla de notas: renormaliza si falta una fuente y no da NaN", () => {
  const esquema = { grupos: [{ peso: 50, fuentes: { marca: 50, as: 50 } }, { peso: 50, fuentes: { sofascore: 100 } }] };
  const r = R.aplicarMezcla({ 1: { pts: 3, jugado: true } }, { 1: { marca: 4, sofascore: 8 } }, esquema);
  assert.equal(r[1].pts, 6);
  assert.equal(r[1].provisional, true);
  const raro = R.aplicarMezcla({ 1: { pts: 3, jugado: true } }, { 1: { marca: "x", as: null } }, esquema);
  assert.ok(Number.isFinite(raro[1].pts));
});

test("oferta de la máquina: entre ±5 % y nunca menos de 100.000", () => {
  for (let i = 0; i <= 10; i++) {
    const o = R.ofertaMaquinaDe(10e6, "mister", i / 10);
    assert.ok(o >= 9.5e6 && o <= 10.5e6);
  }
  assert.equal(R.ofertaMaquinaDe(1000, "mister", 0), 100000);
  assert.equal(R.ofertaMaquinaDe(5e6, "valor"), 5e6);
});

test("puja máxima: nunca negativa con datos vacíos", () => {
  assert.ok(R.pujaMaxima(undefined, undefined, {}) >= 0);
});

test("tandas de ofertas a las 5:00 y 17:00", () => {
  const ahora = Date.UTC(2026, 10, 30, 12);
  assert.ok(R.proximaTandaOfertas(ahora) > ahora);
  assert.ok(R.ultimaTandaOfertas(ahora) <= ahora);
});

test("jornada con partidos adelantados: empieza con el bloque principal y no queda «en juego» semanas", () => {
  const d = 864e5, F = Date.UTC(2027, 1, 13, 15);
  const P = [{ ts: Date.UTC(2026, 11, 2, 19), estado: "played" }, { ts: Date.UTC(2026, 11, 2, 21), estado: "played" },
    ...[0, 1, 1, 1, 2, 2, 2, 3].map((x, i) => ({ ts: F + x * d + i * 36e5, estado: "fixture" }))];
  assert.equal(R.inicioJornada(P), F);
  assert.equal(R.jornadaEnJuego(P), false);
  assert.equal(R.tipoPartido(P[0], P), "adelantado");
  assert.equal(R.jornadaEnJuego(P.map((p, i) => (i === 2 ? { ...p, estado: "played" } : p))), true);
  // Un aplazado sin fecha no bloquea los clausulazos cuando el resto ya se ha jugado.
  const A = [...P.slice(2).map(p => ({ ...p, estado: "played" })), { ts: 0, estado: "fixture" }];
  assert.equal(R.jornadaEnJuego(A), false);
  assert.equal(R.tipoPartido(A[A.length - 1], A), "aplazado");
});

test("jornada adelantada: arranca con su primer adelantado y deja de serlo cuando empieza su bloque principal", () => {
  const d = 864e5, A = Date.UTC(2026, 11, 2, 18), F = Date.UTC(2027, 1, 13, 15);
  const J23 = { partidos: [{ ts: A, estado: "fixture" }, { ts: A + 2.5 * 36e5, estado: "fixture" }, ...[0, 1, 1, 1, 2, 2, 2, 3].map((x, i) => ({ ts: F + x * d + i * 36e5, estado: "fixture" }))] };
  const J15 = { partidos: [...Array(10)].map((_, i) => ({ ts: Date.UTC(2026, 11, 4, 20) + i * 36e5, estado: "fixture" })) };
  const cal = { 15: J15, 23: J23 };
  assert.deepEqual(R.jornadasAdelantadas(cal, 14, A - 5 * d).map(j => j.numero), []);
  assert.deepEqual(R.jornadasAdelantadas(cal, 14, A - d).map(j => j.numero), [23]);
  assert.equal(R.jornadasAdelantadas(cal, 14, A - d)[0].inicio, A);
  assert.deepEqual(R.jornadasAdelantadas(cal, 20, F + 36e5).map(j => j.numero), []);
  assert.equal(R.primerPartido(J23.partidos), A);
});

test("jornadas vivas: con Mister en la J23 (adelantada) se atienden también la J15 que empieza y la J14 recién acabada", () => {
  const d = 864e5, ahora = Date.UTC(2026, 11, 1, 12);
  const mk = (base, est = "fixture") => [...Array(10)].map((_, i) => ({ ts: base + (i % 4) * d + i * 36e5, estado: est }));
  const cal = {
    14: { partidos: mk(Date.UTC(2026, 10, 27, 20), "played") },
    15: { partidos: mk(Date.UTC(2026, 11, 4, 20)) },
    16: { partidos: mk(Date.UTC(2026, 11, 11, 20)) },
    23: { partidos: [{ ts: Date.UTC(2026, 11, 2, 18), estado: "fixture" }, { ts: Date.UTC(2026, 11, 2, 20, 30), estado: "fixture" }, ...mk(Date.UTC(2027, 1, 13, 15)).slice(0, 8)] }
  };
  const v = R.jornadasVivas(cal, 23, ahora);
  assert.deepEqual(v.map(x => x.numero), [14, 15]);
  assert.deepEqual(R.jornadasVivas(cal, 15, ahora).map(x => [x.numero, x.adelantada]), [[14, false], [23, true]]);
});

test("jornada acabada: un aplazado la deja abierta; un cancelado no", () => {
  const P = [{ estado: "played" }, { estado: "played" }];
  assert.equal(R.jornadaAcabada(P), true);
  assert.equal(R.jornadaAcabada([...P, { estado: "postponed" }]), false);
  assert.equal(R.jornadaAcabada([...P, { estado: "fixture" }]), false);
  assert.equal(R.jornadaAcabada([...P, { estado: "cancelled" }]), true);
  assert.equal(R.jornadaAcabada([{ estado: "cancelled" }]), false);
});

test("clausulazos: cerrados solo las 24 h antes de que empiece cada jornada", () => {
  const h = 36e5, base = Date.UTC(2027, 1, 7, 19);
  const pend = Array.from({ length: 8 }, (_, i) => ({ id: i, estado: "fixture", ts: base }));
  const adl = { id: 90, estado: "fixture", ts: Date.UTC(2026, 11, 2, 18) };
  const j23 = { numero: 23, partidos: [...pend, adl, { id: 91, estado: "fixture", ts: Date.UTC(2026, 11, 2, 20, 30) }] };
  // Jornada adelantada: 5 h antes de su primer partido, cerrados (aunque «la actual» sea otra).
  assert.equal(R.clausulasCerradas([{ numero: 15, partidos: [] }, j23], adl.ts - 5 * h), true);
  assert.equal(R.clausulasCerradas([j23], adl.ts - 25 * h), false);
  // En cuanto empieza el primer partido, abiertos (también durante los partidos).
  adl.estado = "live";
  assert.equal(R.clausulasCerradas([j23], adl.ts + 60e3), false);
  // El bloque principal también cierra 24 h antes y abre al empezar.
  assert.equal(R.clausulasCerradas([j23], base - 23 * h), true);
  assert.equal(R.clausulasCerradas([j23], base - 25 * h), false);
  assert.equal(R.clausulasCerradas([j23], base + 60e3), false);
  // Un aplazado sin fecha nueva no cierra nada.
  assert.equal(R.clausulasCerradas([{ partidos: [{ estado: "postponed", ts: Date.now() + h }] }]), false);
});

test("plantilla aleatoria: si no quedan porteros baratos, abre el rango", () => {
  const pool = []; let id = 0;
  for (let i = 0; i < 3; i++) pool.push({ id: String(id++), pos: 1, v: 1e6 });
  for (let i = 0; i < 20; i++) pool.push({ id: String(id++), pos: 1, v: 5e6 + i * 1e5 });
  for (const pos of [2, 3, 4]) for (let i = 0; i < 40; i++) pool.push({ id: String(id++), pos, v: 5e5 + i * 5e4 });
  const ocupados = new Set(["0", "1", "2"]);
  const r = R.plantillaAleatoria(pool, ocupados, x => pool[+x].v, 5e7);
  assert.equal(r?.elegidos.length, 15);
  assert.equal(r.elegidos.filter(p => p.pos === 1).length, 2);
  assert.ok(r.total <= 5e7);
});

test("plantilla aleatoria: portero titular de 1 a 10 M y suplente de 160.000", () => {
  const pool = []; let id = 0;
  const add = (pos, v) => pool.push({ id: String(id++), pos, v, avg: 1 });
  [16e4, 16e4, 5e5, 8e5, 2e6, 5e6, 9e6, 15e6].forEach(v => add(1, v));
  for (const pos of [2, 3, 4]) for (let i = 0; i < 40; i++) add(pos, 5e5 + i * 5e4);
  for (let k = 0; k < 30; k++) {
    const r = R.plantillaAleatoria(pool, new Set(), x => pool[+x].v, 5e7);
    const pt = r.elegidos.filter(p => p.pos === 1);
    assert.equal(pt.length, 2);
    const tit = pool[+r.alineacion.titulares[0]];
    assert.equal(tit.pos, 1);
    assert.ok(tit.v > 1e6 && tit.v < 1e7);
    const sup = pt.find(p => p.id !== tit.id);
    assert.equal(sup.v, 16e4);
    assert.ok(r.alineacion.banquillo.includes(sup.id));
  }
});

// Cláusulas como en Mister (capturas reales: cláusula 25.341.633 sin tocar).
test("cláusulas: saltos de un tercio y coste del 40 % como en Mister", () => {
  const f = { clausulaBase: 25341633 };
  assert.deepEqual([1, 2, 3].map(n => R.clausulaN(f, 0, {}, n)), [33788844, 42236055, 50683266]);
  assert.equal(R.costeCambio(f, 0, {}, 0, 2), 6757768);
});

// Once ideal: mejor formación con los que han jugado, según los puntos de la liga.
test("once ideal: elige la formación que más suma y solo con los que jugaron", () => {
  const pts = { a: { pts: 9, pos: 1, jugado: true }, b: { pts: 20, pos: 1, jugado: false } };
  for (let i = 0; i < 5; i++) pts["d" + i] = { pts: 5, pos: 2, jugado: true };
  for (let i = 0; i < 5; i++) pts["m" + i] = { pts: 3, pos: 3, jugado: true };
  for (let i = 0; i < 3; i++) pts["l" + i] = { pts: 10, pos: 4, jugado: true };
  const o = R.onceIdeal(pts);
  assert.equal(o.formacion, "5-2-3");
  assert.ok(!o.jugadores.some(p => p.id === "b"));
  assert.equal(o.total, 9 + 25 + 6 + 30);
});

test("avisos: un móvil puede silenciar una liga", () => {
  assert.equal(R.ligaSilenciada(["AAA111"], "AAA111"), true);
  assert.equal(R.ligaSilenciada(["AAA111"], "BBB222"), false);
  assert.equal(R.ligaSilenciada(undefined, "AAA111"), false);
});

test("notas: todas a 0 son «sin publicar» y cuentan los puntos de Mister", () => {
  assert.equal(R.notasPublicadas({ marca: 0, as: 0, md: 0, sofascore: 0 }), false);
  assert.equal(R.notasPublicadas({ marca: 0, as: 2, md: 0, sofascore: 0 }), true);
  const map = { 1: { pts: 8, jugado: true, acabado: true, empezado: true } };
  assert.equal(R.aplicarMezcla(map, { 1: { marca: 0, as: 0, md: 0, sofascore: 0 } })[1].pts, 8);
});

test("primeraSinEmpezar: un adelantado de otra jornada no hace saltar jornadas", () => {
  const dia = 864e5, ahora = 100 * dia;
  const cal = { 14: { partidos: [{ ts: ahora - 4 * dia }, { ts: ahora - dia }] }, 15: { partidos: [{ ts: ahora + 3 * dia }] },
    16: { partidos: [{ ts: ahora + 10 * dia }] }, 23: { partidos: [{ ts: ahora + dia }, { ts: ahora + 60 * dia }] } };
  assert.equal(R.primeraSinEmpezar(cal, ahora), 15);
  assert.equal(R.primeraSinEmpezar({}, ahora), null);
});

test("un partido cancelado o aplazado con hora antigua no adelanta el inicio de la jornada", () => {
  const h = 36e5, t = Date.UTC(2027, 1, 7, 19);
  for (const estado of ["cancelled", "canceled", "postponed"]) {
    const ps = [{ estado, ts: t - 24 * h }, { estado: "fixture", ts: t }];
    assert.equal(R.primerPartido(ps), t, estado);
    assert.deepEqual(R.iniciosJornada(ps), [t], estado);
    assert.equal(enDirecto({ estado, ts: Date.now() }), false, estado);
  }
  // Un suspendido pudo llegar a empezar: sigue marcando el inicio.
  assert.equal(R.primerPartido([{ estado: "suspended", ts: t - h }, { estado: "fixture", ts: t }]), t - h);
});

test("«Sube hoy»: sin valor anterior no cuenta como subida", () => {
  assert.equal(subidaDeHoy({ v: 5e6, vp: 0 }), 0);
  assert.equal(subidaDeHoy({ v: 5e6 }), 0);
  assert.equal(subidaDeHoy({ v: 5e6, vp: 4e6 }), 1e6);
});

test("hace cuánto: «ahora», minutos y horas cumplidas", () => {
  const m = n => hace(Date.now() - n * 6e4);
  assert.deepEqual([m(0), m(59), m(90), m(120)], ["ahora", "hace 59 min", "hace 1 h", "hace 2 h"]);
});

test("primeraSinEmpezar: salta una jornada entera cancelada, no una sin fecha todavía", () => {
  const t = Date.UTC(2027, 1, 7, 19), ahora = t - 864e5;
  const j = (estado, ts) => ({ partidos: [{ estado, ts }] });
  assert.equal(R.primeraSinEmpezar({ 1: j("cancelled", t), 2: j("fixture", t + 864e5) }, ahora), 2);
  assert.equal(R.primeraSinEmpezar({ 1: j("fixture"), 2: j("fixture", t) }, ahora), 1);
});

test("puja: lo escrito no se recorta y, si no vale, se dice por qué", () => {
  const lim = { valor: 10e6, max: 42e6, paso: 1e4 };
  assert.equal(leerCifra("45", lim), 45e6);
  assert.equal(leerCifra("41,5", lim), 41.5e6);
  assert.equal(leerCifra("", lim), 0);
  assert.equal(leerCifra("42", { ...lim, max: 41999999 }), 42e6, "pasarse por poco sigue siendo pasarse");
  assert.match(avisoPuja(45e6, 10e6, 42e6), /^Máximo 42/);
  assert.match(avisoPuja(9e6, 10e6, 42e6), /^Mínimo 10/);
  assert.match(avisoPuja(10e6, 10e6, 8e6), /^Te faltan 2\s?M/);
  assert.equal(avisoPuja(10e6, 10e6, 10e6), null);
  assert.equal(avisoPuja(41.5e6, 10e6, 42e6), null);
});

test("entrar con el nombre en otras mayúsculas o sin tilde no crea otro jugador", () => {
  const m = { "Agustín": {}, "Ana": {}, "Peña": {} };
  assert.equal(R.nombreEnLiga(m, "ana"), "Ana");
  assert.equal(R.nombreEnLiga(m, "  AGUSTIN "), "Agustín");
  assert.equal(R.nombreEnLiga(m, "Pena"), null, "la ñ es otra letra");
  assert.equal(R.nombreEnLiga(m, "Beto"), null);
  assert.equal(R.nombreEnLiga(m, ""), null);
  assert.equal(R.nombreEnLiga({ "Ana": {}, "ana": {} }, "ana"), "ana", "si ya hay dos, manda el exacto");
});

test("el plazo de una cesión dura justo sus días aunque el reloj avance al calcularlo", t => {
  let reloj = 1000;
  t.mock.method(Date, "now", () => reloj++);
  const p = R.plazoCesion(7);
  assert.equal(p.hasta - p.desde, 7 * 864e5);
});
