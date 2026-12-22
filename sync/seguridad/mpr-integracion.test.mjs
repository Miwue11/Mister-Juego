// Pruebas de la integración del MPR defensivo con Mister: ventana de lectura, partido en juego, emparejado de jugadores,
// registro compacto y fusión con lo guardado. Sin base de datos ni red.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { cargarConfig } from "../mpr/config/cargar.mjs";
import { notasDefensivas } from "../mpr/defensa/index.mjs";
import { entradasDePartido } from "../mpr/proveedores/espn/entradas.mjs";
import { cercanos, fechasDeJornada, fechaEspn, jornadasALeer, partidosRecientes, tocaLeer } from "../mpr/integracion/ventana.mjs";
import { emparejarJugadores, partidoMisterDe } from "../mpr/integracion/pareja.mjs";
import { fusionar, registroDe } from "../mpr/integracion/registro.mjs";

const CFG = cargarConfig();
const PARTIDO = JSON.parse(readFileSync(new URL("../mpr/fixtures/espn-celta-espanyol.json", import.meta.url), "utf8"));
const H = 36e5;

// ---------- ventana ----------
test("ventana: se lee un partido en juego y uno terminado hace menos de 36 h, no los demás", () => {
  const ahora = Date.UTC(2026, 11, 15, 12);
  assert.equal(tocaLeer({ estado: "in", ts: ahora - H }, ahora), true);
  assert.equal(tocaLeer({ estado: "post", ts: ahora - 20 * H }, ahora), true);
  assert.equal(tocaLeer({ estado: "post", ts: ahora - 40 * H }, ahora), false);
  assert.equal(tocaLeer({ estado: "pre", ts: ahora + H }, ahora), false);
});

test("ventana: solo los días de partidos que ya pueden haber empezado, sin repetir", () => {
  const ahora = Date.UTC(2026, 11, 15, 12);
  const f = fechasDeJornada([{ ts: Date.UTC(2026, 11, 14, 20) }, { ts: Date.UTC(2026, 11, 14, 18) }, { ts: Date.UTC(2026, 11, 20, 20) }, {}], ahora);
  assert.deepEqual(f, ["20261214"]);
  assert.equal(fechaEspn(Date.UTC(2026, 0, 5, 23)), "20260105");
});

test("ventana: además de la actual se leen los adelantados, los aplazados y la jornada recién acabada", () => {
  const ahora = Date.UTC(2026, 11, 15, 12), D = 24 * H;
  const cal = {
    12: { partidos: [{ ts: ahora - 40 * D }, { ts: ahora - 3 * H }] },      // aplazado que se jugó hoy
    16: { partidos: [{ ts: ahora - 20 * H }] },                             // recién acabada
    17: { partidos: [{ ts: ahora + 2 * D }] },                              // actual
    18: { partidos: [{ ts: ahora + 9 * D }] },
    23: { partidos: [{ ts: ahora + H / 2 }, { ts: ahora + 40 * D }] }       // adelantado a punto de empezar
  };
  assert.deepEqual(jornadasALeer(17, cal, ahora), [17, 12, 16, 23]);
  assert.deepEqual(jornadasALeer(17, null, ahora), [17]);
  assert.equal(partidosRecientes(cal[12].partidos, ahora).length, 1, "del aplazado solo se piden sus días, no los de hace meses");
});

test("pareja: un adelantado no se confunde con el partido de esta semana del mismo equipo", () => {
  const ts = Date.UTC(2026, 11, 15, 20), D = 24 * H;
  const adelantado = { id: "a", ts }, normal = { id: "n", ts: ts + 30 * D };
  assert.deepEqual(cercanos([adelantado, normal], ts + H).map(p => p.id), ["a"]);
  assert.deepEqual(cercanos([normal], ts), []);
});

// ---------- partido en juego ----------
test("en juego: los minutos llegan hasta el último minuto visto, no hasta el 90", () => {
  const parcial = { ...PARTIDO, commentary: PARTIDO.commentary.filter(c => { const m = parseInt(c.time.displayValue, 10); return m <= 30; }) };
  const e = entradasDePartido(parcial, { partidoTerminado: false, xg: CFG.xg });
  const titular = e.find(x => x.jugador === "Vanja Drkusic");
  assert.ok(titular.minutos <= 30 && titular.minutos >= 25, `${titular.minutos}`);
  assert.ok(notasDefensivas(e, CFG.defensa).every(n => n.provisional));
  // y solo cuenta el peligro de esos 30 minutos
  assert.ok(titular.enCampo.xgEncajado < 1);
});

// ---------- emparejado con Mister ----------
const mister = {
  id: "m1", jugadores: [
    { id: "1", nombre: "Ángel Fortuño", ev: 0 }, { id: "2", nombre: "Vanja Drkusic", ev: 0 }, { id: "3", nombre: "Clemens Riedel", ev: 0 },
    { id: "4", nombre: "Hartman", ev: 0 }, { id: "5", nombre: "Javi Hernández", ev: 0 }, { id: "6", nombre: "Aleix Febas", ev: 0 }, { id: "7", nombre: "Otro Equipo", ev: 0 }
  ]
};

test("pareja: el partido de Mister se reconoce con al menos 5 nombres y el resto de partidos no", () => {
  const nombres = entradasDePartido(PARTIDO, { partidoTerminado: true, xg: CFG.xg }).map(e => e.jugador);
  assert.equal(partidoMisterDe(nombres, [mister])?.id, "m1");
  assert.equal(partidoMisterDe(nombres, [{ id: "x", jugadores: [{ id: "9", nombre: "Nadie Conocido", ev: 0 }] }]), null);
});

test("pareja: se emparejan por nombre sin tildes y los no encontrados quedan fuera", () => {
  const { porId, sinPareja } = emparejarJugadores({ "Javi Hernandez": "a", "Aleix Febas": "b", "Desconocido Total": "c" }, mister);
  assert.deepEqual(porId, { 5: "a", 6: "b" });
  assert.equal(sinPareja, 1);
});

// ---------- registro y fusión ----------
const notas = notasDefensivas(entradasDePartido(PARTIDO, { partidoTerminado: true, xg: CFG.xg }), CFG.defensa);

test("registro: guarda la nota y su explicación en un objeto pequeño", () => {
  const r = registroDe(notas.find(n => n.jugador === "Yoel Lago"));
  assert.deepEqual([r.nota, r.estado, r.rol, r.perfil, r.provisional], [5.7, "disponible", "campo", "central", false]);
  assert.ok(r.xg > 2 && r.goles === 1 && r.confianza === 100);
  assert.ok(JSON.stringify(r).length < 400);
  const p = registroDe(notas.find(n => n.jugador === "Andrei Radu"));
  assert.deepEqual([p.nota, p.rol, p.remates], [7.9, "portero", 6]);
});

test("fusión: sin cambios no hay escritura; si la bruta cambia queda «corregido»", () => {
  const a = registroDe(notas.find(n => n.jugador === "Yoel Lago"));
  assert.equal(fusionar({ 1: a }, { 1: a }).cambio, false);
  const b = { ...a, bruta: a.bruta - 10, nota: 5.1 };
  const f = fusionar({ 1: a }, { 1: b });
  assert.equal(f.cambio, true);
  assert.deepEqual([f.jugadores[1].estado, f.jugadores[1].brutaAnterior], ["corregido", a.bruta]);
  assert.equal(fusionar({}, { 2: a }).jugadores[2].estado, "disponible");
});

// ---------- el club escrito de dos maneras ----------
test("minutos: si ESPN escribe distinto el club en la ficha y en las jugadas, los cambios y las rojas se encuentran igual", () => {
  const leer = p => entradasDePartido(p, { partidoTerminado: true, xg: CFG.xg }).map(e => [e.jugador, e.minutos]);
  const otroTexto = { ...PARTIDO, commentary: PARTIDO.commentary.map(c => ({ ...c, text: c.text.replaceAll("Celta Vigo", "Real Club Celta de Vigo") })) };
  assert.deepEqual(leer(otroTexto), leer(PARTIDO));
  assert.ok(leer(otroTexto).every(([, m]) => m != null));
});
