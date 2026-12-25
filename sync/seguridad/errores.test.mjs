// Pruebas del contador de errores de los móviles: el código que se guarda y el resumen del árbitro.
import { test } from "node:test";
import assert from "node:assert/strict";
import { textoErrores } from "../arbitro/errores.mjs";
import { pendientesDe } from "../../src/lib/inicio/pendientes.js";
import { vistaPartido } from "../../src/lib/partidos/vistaPartido.js";
import { notasProvisionales } from "../../src/lib/partidos/notasProvisionales.js";
import { datoCabecera } from "../../src/lib/datoCabecera.js";
import { campoDe, valorDeCampo, valorTxt } from "../../src/sections/votos/valorTxt.js";
import { memberStyle, setColores } from "../../src/lib/members.js";
import { textoLesionados } from "../../src/lib/lesionados.js";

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

test("vistaPartido: sin elegir, el no empezado con alineación sale en Alineaciones; lo elegido manda en todos", () => {
  const sinEmpezar = { estado: "fixture", once: {} }, jugado = { estado: "played", once: {} };
  assert.equal(vistaPartido(sinEmpezar, null), "once");
  assert.equal(vistaPartido({ estado: "fixture" }, null), "liga");
  assert.equal(vistaPartido(jugado, null), "liga");
  assert.equal(vistaPartido(jugado, null, "todos"), "todos");
  assert.equal(vistaPartido(sinEmpezar, "liga"), "liga");
});

test("notasProvisionales: solo si falta alguna nota y la jornada sigue abierta", () => {
  const pts = { a: { detalle: [{ quien: "1" }] } };
  const j = (vp, cerrada = false) => ({ jornadaJuego: { cerrada }, puntosEnVivo: { 1: vp } });
  assert.equal(notasProvisionales(j({ fuentes: {} }), pts), true);
  assert.equal(notasProvisionales(j({ fuentes: { as: 5 }, provisional: true }), pts), true);
  assert.equal(notasProvisionales(j({ fuentes: { as: 5 } }), pts), false);
  assert.equal(notasProvisionales(j(undefined), pts), false);
  assert.equal(notasProvisionales(j({ fuentes: {} }, true), pts), false);
});

test("datoCabecera: jornada de cuántas y cuánto falta para que cierre el once", () => {
  const en = ms => ({ 16: { partidos: [{ ts: ahora + ms }, { ts: ahora + ms + H }] }, 17: { partidos: [{ ts: ahora + ms + 170 * H }] } });
  const eq = (ms, mas) => datoCabecera("equipo", { liga: { nombre: "Liga" }, jornada: 16, calendario: en(ms), ahora, ...mas });
  assert.equal(eq(29 * H), "El once cierra en 1 d 5 h");
  assert.equal(eq(100 * H), "El once cierra en 4 d");
  assert.equal(eq(5 * H), "El once cierra en 5 h");
  assert.equal(eq(H / 2), "El once cierra en 30 min");
  assert.equal(eq(-H, { enJuego: true }), "Jornada 16 en juego");
  assert.equal(datoCabecera("equipo", { liga: { nombre: "Liga" }, ahora }), "Liga");
  assert.equal(datoCabecera("tabla", { jornada: 1, calendario: { 1: {}, 2: {} }, ahora }), "Jornada 1 de 2");
  assert.equal(datoCabecera("tabla", { jornada: 16, ahora }), "Jornada 16");
});

test("textoLesionados: cuenta lesiones y dudas por separado", () => {
  assert.equal(textoLesionados([]), "");
  assert.equal(textoLesionados([{ les: "Rotura de fibras" }]), "1 lesionado");
  assert.equal(textoLesionados([{ les: "Rotura de fibras" }, { les: "Esguince" }, { les: "Duda" }]), "2 lesionados y 1 en duda");
});

test("valorTxt: las reglas de dinero se leen en millones y se proponen en millones", () => {
  assert.equal(valorTxt("premio1", 9000000), "9 M");
  assert.equal(valorTxt("cierreHora", 17), "17:00");
  assert.equal(valorTxt("comodines", 2), "2");
  assert.equal(valorTxt("capitan", false), "No");
  assert.equal(campoDe("premio1", 6500000), "6,5");
  assert.equal(campoDe("capitan", true), "no");
  assert.equal(valorDeCampo("premio1", "6,5"), 6500000);
  assert.equal(valorDeCampo("premio1", "900"), 20000000);
  assert.equal(valorDeCampo("comodines", "3"), 3);
  assert.equal(valorDeCampo("capitan", "si"), true);
});

test("memberStyle: la inicial va en blanco solo si se lee sobre el color", () => {
  setColores({ Ana: "#e03131", Eva: "#ff8c1a", Dani: "#f2c230" });
  assert.equal(memberStyle("Ana")["--mc-on"], "#fff");
  assert.equal(memberStyle("Eva")["--mc-on"], "#0b1118");
  assert.equal(memberStyle("Dani")["--mc-on"], "#3a2a00");
  setColores({});
});
