// Pruebas del bloque defensivo del MPR: conversión, disciplina, portero, jugador de campo (con y sin xG en campo),
// estados, confianza, el adaptador de ESPN con un partido real (Celta-Espanyol) y el aislamiento respecto al motor fantasy.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { aNota } from "../mpr/defensa/conversion.mjs";
import { castigoDisciplina } from "../mpr/defensa/disciplina.mjs";
import { notaDefensiva, notasDefensivas } from "../mpr/defensa/index.mjs";
import { marcarCorreccion } from "../mpr/defensa/estado.mjs";
import { tasaParadas } from "../mpr/defensa/portero.mjs";
import { xgDeRemate } from "../mpr/modelos/xg.mjs";
import { entradasDePartido } from "../mpr/proveedores/espn/entradas.mjs";
import { perfilDe } from "../mpr/proveedores/espn/perfil.mjs";
import { minutoDe, normalizar, ordenDe } from "../mpr/proveedores/espn/texto.mjs";
import { movimientos, intervaloDe } from "../mpr/proveedores/espn/minutos.mjs";
import { enCampoDe } from "../mpr/proveedores/espn/enCampo.mjs";

const leer = ruta => JSON.parse(readFileSync(new URL(ruta, import.meta.url), "utf8"));
const CFG = leer("../mpr/config/defensa-v1.json");
const XG = leer("../mpr/config/xg-v1.json");
const PARTIDO = leer("../mpr/fixtures/espn-celta-espanyol.json");
const SIN_TARJETAS = { faltas: 0, amarillas: 0, rojas: 0 };

const campo = (perfil, minutos, enCampo, estadisticas = SIN_TARJETAS) =>
  notaDefensiva({ jugador: "J", equipo: "E", rol: "campo", perfil, minutos, partidoTerminado: true, estadisticas, enCampo }, CFG);
const portero = (paradas, golesEncajados, extra = {}) =>
  notaDefensiva({ jugador: "P", equipo: "E", rol: "portero", perfil: "portero", minutos: 90, partidoTerminado: true,
    estadisticas: { paradas, golesEncajados, amarillas: 0, rojas: 0, ...extra } }, CFG);

// ---------- conversión ----------
test("conversión: 50 es 6,5, 100 ronda 9,6, 0 ronda 3,4 y se recorta a 3-10", () => {
  assert.equal(aNota(50, CFG.conversion), 6.5);
  assert.ok(Math.abs(aNota(100, CFG.conversion) - 9.6) < 0.1);
  assert.ok(Math.abs(aNota(0, CFG.conversion) - 3.4) < 0.1);
  assert.equal(aNota(-500, CFG.conversion), 3);
  assert.equal(aNota(900, CFG.conversion), 10);
});

// ---------- disciplina ----------
test("disciplina: la falta que acaba en tarjeta no se cuenta dos veces", () => {
  const d = castigoDisciplina({ faltas: 4, amarillas: 1, rojas: 0 }, CFG.campo, "central");
  assert.deepEqual([d.faltasNetas, d.castigo], [3, 3 * (3 - 1.1) + 15]);
  const sin = castigoDisciplina({ faltas: 4, amarillas: 1, rojas: 0 }, { ...CFG.campo, descontarFaltaDeTarjeta: false }, "central");
  assert.equal(sin.castigo, 3 * (4 - 1.1) + 15);
});

test("disciplina: las faltas normales de su puesto no castigan y el exceso pesa poco", () => {
  const f = (n, perfil) => castigoDisciplina({ faltas: n, amarillas: 0, rojas: 0 }, CFG.campo, perfil).castigo;
  assert.equal(f(1, "central"), 0);
  assert.equal(f(2, "mediocentroDefensivo"), 0);                 // lo normal de un pivote
  assert.ok(f(2, "central") > 0 && f(2, "central") < 3);         // un central con 2: solo pasa en 0,9
  assert.ok(f(5, "central") < 12);                               // incluso con 5 faltas es un castigo moderado
  assert.equal(f(1, null), 0);                                   // perfil desconocido: referencia genérica de 1,5
});

test("disciplina: nunca hay faltas negativas y una roja directa sin falta cuesta solo la roja", () => {
  const d = castigoDisciplina({ faltas: 0, amarillas: 0, rojas: 1 }, CFG.campo);
  assert.deepEqual([d.faltasNetas, d.castigo], [0, 50]);
});

// ---------- jugador de campo, solo disciplina ----------
test("campo: un cero real (sin faltas ni tarjetas) es 6,5 y disponible", () => {
  const r = campo("central", 90, null);
  assert.deepEqual([r.estado, r.nota, r.bruta], ["disponible", 6.5, 50]);
});

test("campo: muchas faltas puntúan por debajo de ninguna", () => {
  const sin = campo("central", 90, null), con = campo("central", 90, null, { faltas: 6, amarillas: 1, rojas: 0 });
  assert.ok(con.nota < sin.nota - 1, `${con.nota} frente a ${sin.nota}`);
  assert.equal(campo("central", 90, null, { faltas: 1, amarillas: 0, rojas: 0 }).nota, 6.5);   // una falta de un central es lo normal
});

test("campo: sin datos (minutos o estadísticas) queda pendiente, sin nota ni castigo", () => {
  for (const r of [campo("central", null, null), campo("central", 90, null, { faltas: null, amarillas: 0, rojas: 0 })]) {
    assert.deepEqual([r.estado, r.nota, r.bruta, r.desglose], ["pendiente", null, null, null]);
  }
  assert.deepEqual(campo("central", 90, null, { faltas: null, amarillas: 0, rojas: 0 }).faltantes, ["faltas"]);
});

test("campo: sin remates del partido no hay impacto: techo 6,5, parcial y menos confianza", () => {
  const sin = campo("central", 90, null), con = campo("central", 90, { xgEncajado: 0.5, golesEncajados: 0 });
  assert.equal(sin.parcial, true);
  assert.equal(con.parcial, false);
  assert.ok(sin.nota <= 6.5 && sin.confianza < con.confianza);
});

// ---------- jugador de campo, con xG encajado en campo ----------
test("en campo: un central que no concede nada sube por encima de 6,5", () => {
  const r = campo("central", 90, { xgEncajado: 0.5, golesEncajados: 0 });
  assert.ok(r.nota >= 7.2 && r.nota <= 8.0, `${r.nota}`);
  assert.ok(r.desglose.enCampo.impacto > 0);
});

test("en campo: un central en una goleada baja de 5", () => {
  const r = campo("central", 90, { xgEncajado: 2.8, golesEncajados: 3 });
  assert.ok(r.nota < 5, `${r.nota}`);
});

test("en campo: el mismo partido pesa según el perfil y casi nada en un delantero", () => {
  const e = { xgEncajado: 0.3, golesEncajados: 0 };
  const [cen, lat, med, del] = ["central", "lateral", "mediocentro", "delantero"].map(p => campo(p, 90, e).nota);
  assert.ok(cen > lat && lat > med && med > del, `${cen} ${lat} ${med} ${del}`);
  assert.ok(del - 6.5 < 0.3, `delantero ${del}`);
});

test("en campo: un perfil desconocido recibe poco crédito, no el del central", () => {
  const e = { xgEncajado: 0.3, golesEncajados: 0 };
  assert.ok(campo(null, 90, e).nota < campo("central", 90, e).nota);
});

test("en campo: un cameo de 10 minutos apenas mueve la nota y su confianza es baja", () => {
  const r = campo("central", 10, { xgEncajado: 0, golesEncajados: 0 });
  assert.ok(Math.abs(r.desglose.enCampo.impacto) < 3 && r.nota < 6.9, `${r.nota}`);
  assert.ok(r.confianza < 20);
});

test("en campo: el impacto está acotado y se mezcla xG con goles sin sumarlos", () => {
  assert.equal(campo("central", 90, { xgEncajado: 10, golesEncajados: 8 }).desglose.enCampo.impacto, -CFG.enCampo.maximo);
  const c = campo("central", 90, { xgEncajado: 1, golesEncajados: 1 }).desglose.enCampo;
  assert.equal(c.concedido, 1);
});

test("en campo: la nota y la disciplina se combinan sin repetir eventos", () => {
  const e = { xgEncajado: 0.5, golesEncajados: 0 };
  const limpio = campo("central", 90, e), sucio = campo("central", 90, e, { faltas: 2, amarillas: 1, rojas: 0 });
  assert.equal(sucio.bruta, limpio.bruta - 15);   // 2 faltas y 1 amarilla: una falta neta, dentro de lo normal, y la amarilla
});

// ---------- portero ----------
test("portero: sin remates 6,5; con paradas sube; con goles baja", () => {
  assert.equal(portero(0, 0).nota, 6.5);
  assert.equal(portero(3, 1).nota, 6.9);
  assert.equal(portero(5, 1).nota, 7.9);
  assert.equal(portero(0, 3).nota, 3.7);
});

test("portero: la tasa de paradas se ajusta hacia la esperada con pocos remates", () => {
  const t = tasaParadas(1, 0, CFG.portero);
  assert.equal(t.observada, 1);
  assert.ok(t.ajustada < 0.9 && t.ajustada > CFG.portero.tasaParadasEsperada);
  assert.equal(tasaParadas(0, 0, CFG.portero).observada, null);
});

test("portero: una roja baja la nota y la ausencia de paradas es dato no disponible", () => {
  assert.ok(portero(3, 0, { rojas: 1 }).nota < portero(3, 0).nota - 2);
  const r = portero(null, 1);
  assert.deepEqual([r.estado, r.nota], ["pendiente", null]);
});

// ---------- estado ----------
test("estado: un cambio posterior de la bruta marca «corregido» y conserva la anterior", () => {
  const antes = campo("central", 90, null);
  const despues = marcarCorreccion(antes, campo("central", 90, null, { faltas: 2, amarillas: 0, rojas: 0 }));
  assert.deepEqual([despues.estado, despues.brutaAnterior], ["corregido", 50]);
  assert.equal(marcarCorreccion(antes, campo("central", 90, null)).estado, "disponible");
  assert.equal(marcarCorreccion({ ...antes, estado: "pendiente" }, campo("central", 90, null)).estado, "disponible");
});

// ---------- xG ----------
test("xG: penalti fijo, más peligro cerca y de frente, menos de cabeza", () => {
  assert.equal(xgDeRemate({ penalti: true }, XG), 0.76);
  const cerca = xgDeRemate({ x: 94, y: 50 }, XG), lejos = xgDeRemate({ x: 72, y: 50 }, XG), ladoCerca = xgDeRemate({ x: 94, y: 20 }, XG);
  assert.ok(cerca > 0.3 && lejos < 0.06 && cerca > ladoCerca);
  assert.ok(xgDeRemate({ x: 94, y: 50, cabeza: true }, XG) < cerca);
});

// ---------- adaptador de ESPN con un partido real ----------
const entradas = entradasDePartido(PARTIDO, { partidoTerminado: true, xg: XG });
const notas = notasDefensivas(entradas, CFG);
const de = nombre => notas.find(n => n.jugador === nombre);

test("ESPN: solo salen los que jugaron y todos con minutos conocidos", () => {
  assert.equal(entradas.length, 32);
  assert.ok(entradas.every(e => e.minutos > 0));
});

test("ESPN: minutos de titulares, cambios y expulsión", () => {
  assert.equal(de("Javier Puado").minutos, 8);                 // suplente que entró en el 89 (el partido llegó al 97 con descuentos)
  assert.equal(de("Javi Hernandez").minutos, 83);              // salió en el 83
  assert.equal(de("Aleix Febas").minutos, 94);                 // segunda amarilla en el 90+4
  assert.ok(de("Ángel Fortuño").minutos >= 90);
});

test("ESPN: la doble amarilla viene como roja y cuesta solo 50, sin doble conteo", () => {
  const f = de("Aleix Febas");
  assert.deepEqual([f.desglose.castigo, f.desglose.rojas, f.desglose.amarillas], [50, 1, 0]);
});

test("ESPN: un gol solo cuenta a los que estaban en el campo en ese minuto", () => {
  const en = n => entradas.find(e => e.jugador === n).enCampo.golesEncajados;
  assert.equal(en("Edu Expósito"), 1);      // titular, el Celta marcó al 84
  assert.equal(en("Javi Hernandez"), 0);    // salió en el 83
  assert.equal(en("Marcos Fernández"), 0);  // salió en el 70
  assert.equal(entradas.find(e => e.jugador === "Quilindschy Hartman").enCampo.golesEncajados, 1);
});

test("ESPN: el xG del partido es razonable y los rivales no se mezclan", () => {
  const xgEsp = entradas.find(e => e.jugador === "Vanja Drkusic").enCampo.xgEncajado;   // lo que remató el Celta
  const xgCel = entradas.find(e => e.jugador === "Yoel Lago").enCampo.xgEncajado;       // lo que remató el Espanyol
  assert.ok(xgEsp > 1 && xgEsp < 2.5 && xgCel > xgEsp, `${xgEsp} ${xgCel}`);
});

test("ESPN: los porteros salen con su nota y los de campo no llevan datos de portero", () => {
  assert.equal(de("Ángel Fortuño").nota, 6.9);
  assert.equal(de("Andrei Radu").nota, 7.9);
  assert.ok(entradas.filter(e => e.rol === "campo").every(e => e.estadisticas.paradas === null));
});

test("ESPN: partido sin remates en las jugadas no inventa impacto", () => {
  const sinRemates = { ...PARTIDO, commentary: PARTIDO.commentary.filter(c => !/shot|goal|penalty/.test(c.play.type.type)) };
  const n = notasDefensivas(entradasDePartido(sinRemates, { partidoTerminado: true, xg: XG }), CFG).filter(x => x.rol === "campo" && x.estado === "disponible");
  assert.ok(n.length > 10 && n.every(x => x.parcial && x.nota <= 6.5));
});

test("ESPN: un partido en juego sale como provisional", () => {
  assert.ok(notasDefensivas(entradasDePartido(PARTIDO, { partidoTerminado: false, xg: XG }), CFG).every(n => n.provisional));
  assert.ok(notas.every(n => !n.provisional));
});

// ---------- perfil y texto ----------
test("perfil: puestos de ESPN y carrileros según la defensa", () => {
  assert.equal(perfilDe("G", "4-4-2"), "portero");
  assert.equal(perfilDe("CD-L", "3-4-3"), "central");
  assert.equal(perfilDe("LM", "3-4-2-1"), "lateral");
  assert.equal(perfilDe("LM", "4-4-2"), "extremo");
  assert.equal(perfilDe("CF-R", "3-4-3"), "extremo");
  assert.equal(perfilDe("CF-L", "3-4-2-1"), "mediapunta");
  assert.equal(perfilDe("CF-R", "4-4-2"), "delantero");
  assert.equal(perfilDe("F", "3-4-3"), "delantero");
  assert.equal(perfilDe("SUB", "3-4-3"), null);
});

test("texto: minutos con descuentos y nombres sin tildes", () => {
  assert.deepEqual(["62'", "90'+2'", "45'+1'", "", null].map(minutoDe), [62, 92, 46, null, null]);
  assert.equal(normalizar("Javi Hernández"), normalizar("Javi Hernandez"));
});

// ---------- aislamiento ----------
test("aislamiento: el MPR no importa el motor fantasy, las notas de cronistas ni SofaScore, y no los saca", () => {
  const archivos = dir => readdirSync(dir).flatMap(f => statSync(join(dir, f)).isDirectory() ? archivos(join(dir, f)) : [join(dir, f)]);
  // El motor y el adaptador de ESPN; `integracion/` es el pegamento con Mister y sí puede leer sus datos.
  for (const f of archivos(new URL("../mpr", import.meta.url).pathname).filter(f => f.endsWith(".mjs") && !f.includes("/integracion/"))) {
    const importaciones = readFileSync(f, "utf8").split("\n").filter(l => /^\s*import\b/.test(l)).join("\n");
    assert.doesNotMatch(importaciones, /shared\/|reglas|notas|puntuacion|futbolfantasy/i, f);
  }
  const salida = JSON.stringify(notas);
  assert.doesNotMatch(salida, /"(marca|as|md|sofascore)"/);
});

test("ESPN: un gol en el descuento de la primera parte es del que estaba, no del que entra en el descanso", () => {
  const momento = (minuto, parte) => ({ time: { displayValue: minuto }, play: { period: { number: parte } } });
  const gol = ordenDe(momento("45'+3'", 1)), descanso = ordenDe(momento("45'", 2));
  assert.ok(gol < descanso);
  const remates = [{ equipo: "B", minuto: 48, orden: gol, gol: true, xgFijo: 0.3 }];
  const mov = movimientos([{ ...momento("45'", 2), play: { period: { number: 2 }, type: { type: "substitution" }, participants: [{ athlete: { displayName: "Entra" } }, { athlete: { displayName: "Sale" } }] } }], ["Entra", "Sale"]);
  const de = jugador => enCampoDe(remates, "A", intervaloDe(jugador, mov, {}, 95), XG).golesEncajados;
  assert.equal(de({ nombre: "Entra", titular: false, entra: true }), 0);
  assert.equal(de({ nombre: "Sale", titular: true, sale: true }), 1);
});
