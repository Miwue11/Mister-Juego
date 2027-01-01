// Pruebas del MPR completo: normalización, creación desde remates de ESPN, decisivas, reparto de pesos y aislamiento del motor fantasy.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { zDeP, percentilDe, sDe } from "../mpr/completo/estadistica.mjs";
import { combinar } from "../mpr/completo/combinar.mjs";
import { decisivasA } from "../mpr/completo/decisivas.mjs";
import { notaCompleta } from "../mpr/completo/index.mjs";
import { cargarConfig } from "../mpr/config/cargar.mjs";
import { creacionDePartido, creacionDe } from "../mpr/proveedores/espn/creacion.mjs";
import { penaltisLanzadosDe } from "../mpr/proveedores/espn/penaltis.mjs";
import { rematesDePartido } from "../mpr/proveedores/espn/remates.mjs";

const cfg = cargarConfig();
const jugada = (tipo, texto, nombres, x, y, equipo = "A", min = "10'") => ({
  text: texto, time: { displayValue: min },
  play: { type: { type: tipo }, team: { displayName: equipo }, fieldPositionX: x, fieldPositionY: y, participants: nombres.map(n => ({ athlete: { displayName: n } })) }
});
const entrada = (o = {}) => ({
  jugador: "X", equipo: "A", rol: "campo", perfil: "delantero", partidoTerminado: true, minutos: 90, enCampo: { xgEncajado: 1.3, golesEncajados: 1 },
  creacion: { xg: 0, xa: 0, pc: 0, oc: 0, grandesFalladas: 0 },
  estadisticas: { faltas: 1, amarillas: 0, rojas: 0, goles: 0, asistencias: 0, propias: 0, penaltisMarcados: 0, penaltisFallados: 0 }, ...o
});

test("zDeP: simétrica y 0 en la mediana", () => {
  assert.ok(Math.abs(zDeP(0.5)) < 1e-3);
  assert.ok(Math.abs(zDeP(0.975) - 1.96) < 0.01);
  assert.ok(Math.abs(zDeP(0.1) + zDeP(0.9)) < 1e-9);
});

test("percentilDe usa rango medio con los ceros de la referencia", () => {
  const tabla = [...Array(60).fill(0), ...Array(41).fill(1)];
  assert.ok(Math.abs(percentilDe(0, tabla) - 30 / 101) < 1e-9);
  assert.equal(percentilDe(5, tabla), 0.99);
  assert.ok(sDe(5, tabla) > 50 && sDe(0, tabla) < 50);
});

test("creación: tirador y asistente salen de participants, sin contar penaltis", () => {
  const jugadas = [
    jugada("shot-on-target", "Attempt saved. Ana (A) shot. Assisted by Beto.", ["Ana", "Beto"], 92, 50),
    jugada("goal---header", "Goal! Ana (A) header. Assisted by Beto with a cross.", ["Ana", "Beto"], 95, 50),
    jugada("penalty---scored", "Goal! Ana (A) converts the penalty", ["Ana"], 88, 50),
    jugada("penalty---missed", "Penalty missed", ["Cris"], 88, 50),
    jugada("shot-off-target", "Attempt missed. Cris (A) shot.", ["Cris"], 70, 30)
  ];
  const remates = rematesDePartido(jugadas);
  assert.equal(remates.length, 5, "el gol de cabeza y los penaltis cuentan como remates");
  const por = creacionDePartido(remates, jugadas, cfg.xg, cfg.completo.umbrales);
  const ana = creacionDe(por, "Ana"), beto = creacionDe(por, "Beto"), cris = creacionDe(por, "Cris");
  const penaltis = penaltisLanzadosDe(jugadas);
  assert.equal(penaltis.get("ana").marcados, 1);
  assert.ok(ana.xg > 0.3 && Math.abs(ana.xg - beto.xa) < 1e-9);
  assert.equal(beto.pc, 2);
  assert.equal(beto.oc, 2);
  assert.equal(penaltis.get("cris").fallados, 1);
  assert.ok(cris.xg > 0);
  assert.equal(creacionDe(por, "Nadie").xg, 0);
  assert.equal(creacionDe(creacionDePartido([], [], cfg.xg, cfg.completo.umbrales), "Ana"), null, "sin remates no se sabe: null");
});

test("decisivas: gol suma, propia y penalti fallado restan, neutro es 50", () => {
  const e = (est, c) => entrada({ estadisticas: { faltas: 0, amarillas: 0, rojas: 0, goles: 0, asistencias: 0, propias: 0, ...est }, creacion: { ...entrada().creacion, ...c } });
  assert.equal(decisivasA(e({}, {}), cfg.completo).S, 50);
  assert.ok(decisivasA(e({ goles: 1 }, {}), cfg.completo).S > 75);
  assert.ok(decisivasA(e({ goles: 2 }, {}), cfg.completo).S > decisivasA(e({ goles: 1 }, {}), cfg.completo).S);
  assert.ok(decisivasA(e({ propias: 1 }, {}), cfg.completo).S < 30);
  assert.ok(decisivasA(e({ penaltisFallados: 1 }, {}), cfg.completo).S < 40);
  assert.equal(decisivasA(e({ goles: null }, {}), cfg.completo), null);
});

test("combinar reparte el peso de lo no disponible entre lo disponible", () => {
  const c = combinar({ C: { S: 60 }, D: { S: 40 }, A: null, P: null, E: null }, { C: 40, P: 10, D: 20, E: 20, A: 10 });
  assert.ok(Math.abs(c.pesosUsados.C - 2 / 3) < 1e-9 && Math.abs(c.pesosUsados.D - 1 / 3) < 1e-9);
  assert.ok(Math.abs(c.bruta - (60 * 2 / 3 + 40 / 3)) < 1e-9);
  assert.equal(c.cobertura, 0.6);
  assert.deepEqual(c.noDisponibles.sort(), ["A", "E", "P"]);
  assert.equal(combinar({ C: null }, { C: 100 }), null);
});

test("nota completa: un delantero con gol y xG sube; los pesos usados suman 100", () => {
  const neutro = notaCompleta(entrada(), cfg), bueno = notaCompleta(entrada({ creacion: { ...entrada().creacion, xg: 1.1, xa: 0.3, pc: 2, oc: 1 }, estadisticas: { ...entrada().estadisticas, goles: 2 } }), cfg);
  assert.ok(bueno.nota > neutro.nota + 1.5, `${bueno.nota} vs ${neutro.nota}`);
  assert.ok(neutro.nota < 6.5 + 0.01, "sin hacer nada un delantero no sube de 6,5");
  assert.equal(Math.round(Object.values(bueno.pesos).reduce((a, b) => a + b, 0) * 100), 100);
  assert.deepEqual(bueno.noDisponibles.sort(), ["E", "P"]);
  assert.equal(bueno.cobertura, 0.7);
  assert.equal(bueno.confianza, 70);
  assert.ok(bueno.destacados.some(d => d.texto === "2 goles"));
});

test("nota completa: el defensa depende sobre todo de la defensa; la expulsión hunde", () => {
  const central = (o = {}) => notaCompleta(entrada({ perfil: "central", enCampo: { xgEncajado: 0, golesEncajados: 0 }, ...o }), cfg);
  assert.ok(central().nota > 6.5, "portería a cero con peligro nulo sube");
  assert.ok(central({ estadisticas: { faltas: 1, amarillas: 0, rojas: 1, goles: 0, asistencias: 0, propias: 0 } }).nota < central().nota - 1);
  assert.ok(notaCompleta(entrada({ perfil: "central", enCampo: { xgEncajado: 3, golesEncajados: 3 } }), cfg).nota < 6);
});

test("nota completa: portero solo con defensa, confianza ≤ 35; sin datos queda pendiente", () => {
  const p = notaCompleta(entrada({ rol: "portero", perfil: "portero", creacion: null, enCampo: null, estadisticas: { faltas: null, amarillas: 0, rojas: 0, paradas: 4, golesEncajados: 0, goles: 0, asistencias: 0, propias: 0 } }), cfg);
  assert.ok(p.nota > 6.5 && p.confianza <= 35);
  assert.equal(notaCompleta(entrada({ minutos: null }), cfg).estado, "pendiente");
});

test("sin remates en el partido: la creación queda fuera, la nota sale y baja la confianza", () => {
  const n = notaCompleta(entrada({ creacion: null, enCampo: null }), cfg);
  assert.ok(n.nota != null && n.parcial && !n.dimensiones.C);
  assert.ok(n.confianza < 70);
});

test("aislamiento: sync/mpr/completo no importa nada del motor fantasy ni de las notas de cronistas", () => {
  for (const f of readdirSync(new URL("../mpr/completo/", import.meta.url))) {
    const src = readFileSync(new URL("../mpr/completo/" + f, import.meta.url), "utf8");
    assert.ok(!/shared\/reglas|\.\.\/notas|puntuacion|futbolfantasy/.test(src.replace(/\/\/.*$/gm, "")), f);
  }
  const salida = JSON.stringify(notaCompleta(entrada(), cfg));
  assert.ok(!/marca|sofascore|"as"|"md"/.test(salida));
});

test("puntos fantasy del MPR: nota → puntos, eventos del juego, asistencia y castigos nuevos", async () => {
  const { puntosFantasyMpr } = await import("../mpr/integracion/puntosFantasy.mjs");
  const c = cfg.puntos;
  assert.equal(puntosFantasyMpr({ nota: null, pos: 4 }, c), null);
  assert.deepEqual([6, 6.3, 7, 8, 9, 4].map(n => puntosFantasyMpr({ nota: n, pos: 4 }, c).nota), [4, 4, 6, 8, 10, 0]);
  assert.equal(puntosFantasyMpr({ nota: 10, pos: 4 }, c).nota, 12);
  assert.equal(puntosFantasyMpr({ nota: 1, pos: 4 }, c).nota, -4);
  const t = puntosFantasyMpr({ nota: 7, pos: 3, eventos: [{ c: "goal" }, { c: "penalty" }, { c: "red" }], asistencias: 2, penaltisFallados: 1, propias: 1 }, c);
  assert.deepEqual(t, { nota: 6, eventos: 4 + 3 - 6, asistencias: 2, castigos: -4, total: 6 + 1 + 2 - 4 });
});

test("MPR como fuente de liga: preset, fórmula, notas/ y colores", async () => {
  const R = await import("../../shared/reglas.js");
  const { aplicarMpr } = await import("../notas/mprFuente.mjs");
  assert.ok(R.FUENTES.mpr && R.CORTO.mpr);
  const solo = R.PRESETS_PUNTUACION.find(([n]) => /MPR experimental/.test(n))[1];
  assert.deepEqual(R.pesosDe({ puntuacion: solo }), solo);
  assert.deepEqual(R.pesoFuentes(solo), { mpr: 100 });
  const mixto = R.PRESETS_PUNTUACION.find(([n]) => /\+ MPR 50/.test(n))[1];
  assert.equal(Object.values(R.pesoFuentes(mixto)).reduce((a, b) => a + b, 0), 100);
  // Se guarda en notas/ junto a lo demás y solo lo usa quien lo ponga en su fórmula.
  const doc = { jugadores: { 1: { marca: 6, as: 6, md: 6, sofascore: 6 }, 2: {} } };
  assert.equal(aplicarMpr(doc, { jugadores: { 1: { pts: { total: 11 } }, 2: { pts: null }, 3: { pts: { total: 4 } } } }), 2);
  assert.equal(doc.jugadores[1].mpr, 11); assert.equal(doc.jugadores[1].marca, 6);
  // Los eventos salen de Mister ahora: una roja posterior al cálculo del MPR (eventos 0) resta 6.
  const d2 = { jugadores: {} };
  aplicarMpr(d2, { jugadores: { 5: { pts: { total: 5, eventos: 0 } } } }, [{ jugadores: [{ id: "5", ev: -6 }] }]);
  assert.equal(d2.jugadores[5].mpr, -1);
  const map = { 1: { jugado: true, pts: 3 }, 3: { jugado: true, pts: 3 } };
  assert.equal(R.aplicarMezcla(map, doc.jugadores, solo)[1].pts, 11);
  assert.equal(R.aplicarMezcla(map, doc.jugadores, R.pesosDe({}))[1].pts, 6, "las ligas de siempre no cambian");
  assert.equal(R.aplicarMezcla(map, doc.jugadores, solo)[3].pts, 4);
  assert.deepEqual([4.9, 5, 6, 7, 8, 9.5, null].map(R.nivelNota), ["neg", "mal", "med", "bien", "top", "top", "nj"]);
  assert.deepEqual([10, 40, 50, 65, 90].map(R.nivelDimension), ["neg", "mal", "med", "bien", "top"]);
});

test("asistencia MPR: 2 en portero y defensa, 1 en medio y delantero", async () => {
  const { puntosFantasyMpr } = await import("../mpr/integracion/puntosFantasy.mjs");
  const a = pos => puntosFantasyMpr({ nota: 6, pos, asistencias: 1 }, cfg.puntos).asistencias;
  assert.deepEqual([1, 2, 3, 4].map(a), [2, 2, 1, 1]);
});

test("gol en propia: cuenta como gol encajado de su equipo y castiga al culpable", async () => {
  const { propiasPuerta } = await import("../mpr/proveedores/espn/remates.mjs");
  const { enCampoDe } = await import("../mpr/proveedores/espn/enCampo.mjs");
  const { penaltisCometidosDe } = await import("../mpr/proveedores/espn/creacion.mjs");
  const jugadas = [
    { text: "Own Goal by Copete, Valencia. Atletico Madrid 1, Valencia 0.", time: { displayValue: "18'" }, play: { type: { type: "own-goal" }, team: { displayName: "Atletico Madrid" }, participants: [{ athlete: { displayName: "Copete" } }] } },
    { text: "Penalty conceded by Marc Santos (Levante) with a handball in the penalty area.", time: { displayValue: "63'" }, play: { type: { type: "foul" } } }
  ];
  const propias = propiasPuerta(jugadas, cfg.xg);
  assert.equal(propias.length, 1);
  const val = enCampoDe(propias, "Valencia", { desdeOrden: 0, hastaOrden: Infinity }, cfg.xg);
  assert.equal(val.golesEncajados, 1);
  assert.equal(val.xgEncajado, cfg.xg.xgPropiaPuerta);
  assert.equal(enCampoDe(propias, "Atletico Madrid", { desdeOrden: 0, hastaOrden: Infinity }, cfg.xg).golesEncajados, 0, "el que se beneficia no encaja");
  assert.equal(penaltisCometidosDe(jugadas).get("marc santos"), 1);
  const limpio = notaCompleta(entrada({ perfil: "central", enCampo: { xgEncajado: 0.6, golesEncajados: 1 } }), cfg);
  const propia = notaCompleta(entrada({ perfil: "central", enCampo: { xgEncajado: 1.1, golesEncajados: 2 }, estadisticas: { ...entrada().estadisticas, propias: 1 } }), cfg);
  assert.ok(propia.nota < limpio.nota - 1, `${propia.nota} vs ${limpio.nota}`);
  const penalti = notaCompleta(entrada({ perfil: "central", enCampo: { xgEncajado: 0.6, golesEncajados: 1 }, estadisticas: { ...entrada().estadisticas, penaltisCometidos: 1 } }), cfg);
  assert.ok(penalti.nota < limpio.nota && penalti.destacados.some(d => d.texto === "Penalti cometido"));
});

test("la roja y el penalti fallado también pesan en delanteros (dimensión A)", () => {
  const base = entrada({ minutos: 30 });
  const roja = notaCompleta({ ...base, estadisticas: { ...base.estadisticas, rojas: 1 } }, cfg);
  const falla = notaCompleta({ ...base, estadisticas: { ...base.estadisticas, penaltisFallados: 1 } }, cfg);
  const normal = notaCompleta(base, cfg);
  assert.ok(roja.nota < normal.nota - 0.8 && falla.nota < normal.nota - 0.8, `${roja.nota} ${falla.nota} ${normal.nota}`);
});

test("pocos minutos: el centro de los puntos baja (10 min con penalti fallado ≈ −2)", async () => {
  const { puntosFantasyMpr } = await import("../mpr/integracion/puntosFantasy.mjs");
  const c = cfg.puntos;
  const pts = (nota, minutos, extra = {}) => puntosFantasyMpr({ nota, minutos, pos: 4, ...extra }, c);
  assert.equal(pts(6, 90).nota, 4);
  assert.equal(pts(6, 45).nota, 4);
  assert.equal(pts(6, 10).nota, 2);
  assert.equal(pts(5.2, 10, { penaltisFallados: 1 }).total, -2);
  assert.equal(pts(6, null).nota, 4, "sin minutos no se recorta");
});

test("penaltis: constan aunque ESPN no mande coordenadas, y sin jugadas no se sabe", () => {
  const sinCoordenadas = jugada("penalty---saved", "Penalty saved. Ana (A)", ["Ana"]);
  assert.equal(rematesDePartido([sinCoordenadas]).length, 0);
  assert.equal(penaltisLanzadosDe([sinCoordenadas]).get("ana").fallados, 1);
  assert.equal(penaltisLanzadosDe([]), null);
  const a = decisivasA(entrada({ creacion: null, estadisticas: { ...entrada().estadisticas, penaltisFallados: 1 } }), cfg.completo);
  assert.ok(a.S < 40);
});
