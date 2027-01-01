// Pruebas de shared/reglas/alineacion.js: puntuar (capitán, suplentes, huecos), alineacionValida (comodín)
// y sanearAlineacion (datos manipulados). Sin base de datos: solo las reglas puras.
import { test } from "node:test";
import assert from "node:assert/strict";
import { puntuar, alineacionValida, sanearAlineacion } from "../../shared/reglas/alineacion.js";
import { siguienteJornada } from "../../src/lib/partidos/siguienteJornada.js";
import { equiposVisibles } from "../../src/lib/onceVisible.js";
import { cambiarFormacion, olvidarApartados, SIN_APARTADOS } from "../../src/lib/alinear.js";

// Once 4-4-2 completo: 1 PT (id 1), 4 DF (2-5), 4 MC (6-9), 2 DL (10-11); banquillo 12 (DF), 13 (MC), 14 (DL).
const POS = { 1: 1, 2: 2, 3: 2, 4: 2, 5: 2, 6: 3, 7: 3, 8: 3, 9: 3, 10: 4, 11: 4, 12: 2, 13: 3, 14: 4, 15: 1 };
const EQ = Object.fromEntries(Object.keys(POS).map(id => [id, 100 + +id]));
const TIT = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const posDe = id => POS[id] || 0;
const once = extra => ({ formacion: "4-4-2", titulares: [...TIT], banquillo: [12, 13, 14], capitan: 10, posiciones: POS, equipos: EQ, ...extra });
const jugo = pts => ({ pts, jugado: true, acabado: true });
const noJugo = { pts: 0, jugado: false, acabado: true };
// Todos los titulares sacan 2 puntos (11 × 2 = 22).
const todos = (extra = {}) => ({ ...Object.fromEntries(TIT.map(id => [id, jugo(2)])), ...extra });

// ---------- puntuar ----------
test("puntuar: suma los puntos de los titulares y duplica los del capitán", () => {
  const r = puntuar(once(), todos({ 10: jugo(5) }));
  assert.equal(r.total, 10 * 2 + 5 * 2);
  assert.equal(r.huecos, 0);
  assert.equal(r.detalle.find(d => d.id === 10).cap, true);
  assert.equal(r.detalle.filter(d => d.cap).length, 1);
});

test("puntuar: el capitán con puntos negativos también se duplica", () => {
  assert.equal(puntuar(once(), todos({ 10: jugo(-3) })).total, 10 * 2 - 6);
});

test("puntuar: sin la opción de capitán no se duplica nada", () => {
  const r = puntuar(once(), todos({ 10: jugo(5) }), { capitan: false });
  assert.equal(r.total, 10 * 2 + 5);
  assert.equal(r.detalle.some(d => d.cap), false);
});

test("puntuar: sin capitán elegido no se duplica a nadie", () => {
  assert.equal(puntuar(once({ capitan: null }), todos()).total, 22);
});

test("puntuar: un capitán que no juega no duplica nada", () => {
  const r = puntuar(once({ banquillo: [] }), todos({ 10: noJugo }));
  assert.equal(r.total, 10 * 2);
  assert.equal(r.detalle.some(d => d.cap), false);
});

test("puntuar: si el capitán no juega y entra su suplente, el suplente no duplica", () => {
  const r = puntuar(once(), todos({ 10: noJugo, 14: jugo(7) }));
  const d = r.detalle.find(x => x.id === 10);
  assert.equal(d.quien, 14);
  assert.equal(d.pts, 7);
  assert.equal(d.cap, false);
  assert.equal(r.total, 10 * 2 + 7);
});

test("puntuar: un titular que no juega lo cambia el primer suplente de su puesto que haya jugado", () => {
  const r = puntuar(once(), todos({ 3: noJugo, 12: noJugo, 13: jugo(9) }), { capitan: false });
  // El banquillo tiene un DF (12) que no jugó y un MC (13): el DF titular se queda a 0, el MC no vale.
  assert.equal(r.detalle.find(d => d.id === 3).quien, 3);
  assert.equal(r.total, 10 * 2);
  const ok = puntuar(once(), todos({ 3: noJugo, 12: jugo(6) }), { capitan: false });
  assert.equal(ok.detalle.find(d => d.id === 3).quien, 12);
  assert.equal(ok.total, 10 * 2 + 6);
});

test("puntuar: un mismo suplente no sustituye a dos titulares", () => {
  const r = puntuar(once(), todos({ 2: noJugo, 3: noJugo, 12: jugo(6) }), { capitan: false });
  assert.equal(r.detalle.filter(d => d.quien === 12).length, 1);
  assert.equal(r.total, 9 * 2 + 6);
});

test("puntuar: dos titulares sin jugar usan dos suplentes distintos del mismo puesto", () => {
  const al = once({ banquillo: [12, 15, 13], posiciones: { ...POS, 15: 2 } });
  const r = puntuar(al, todos({ 2: noJugo, 3: noJugo, 12: jugo(4), 15: jugo(5) }), { capitan: false });
  assert.deepEqual(r.detalle.filter(d => d.quien !== d.id).map(d => d.quien), [12, 15]);
  assert.equal(r.total, 9 * 2 + 4 + 5);
});

test("puntuar: el suplente solo entra si el partido del titular ya ha acabado", () => {
  const sinAcabar = { pts: 0, jugado: false, acabado: false };
  const r = puntuar(once(), todos({ 3: sinAcabar, 12: jugo(6) }), { capitan: false });
  assert.equal(r.detalle.find(d => d.id === 3).quien, 3);
  assert.equal(r.total, 10 * 2);
});

test("puntuar: con suplentes desactivados no entra nadie", () => {
  const r = puntuar(once(), todos({ 3: noJugo, 12: jugo(6) }), { capitan: false, suplentes: false });
  assert.equal(r.total, 10 * 2);
});

test("puntuar: cada hueco vacío del once resta 4", () => {
  const r = puntuar(once({ titulares: TIT.slice(0, 9), capitan: null }), todos(), { capitan: false });
  assert.equal(r.huecos, 2);
  assert.equal(r.total, 9 * 2 - 8);
});

test("puntuar: sin ningún titular son 11 huecos y, como en Mister, se puntúa 0 (no −44)", () => {
  const r = puntuar({ formacion: "4-4-2", titulares: [], banquillo: [] }, {});
  assert.equal(r.huecos, 11);
  assert.equal(r.total, 0);
});

test("puntuar: la formación elegida decide cuántos huecos hay", () => {
  const al = once({ formacion: "3-5-2", titulares: TIT.slice(0, 10), capitan: null });
  assert.equal(puntuar(al, todos(), { capitan: false }).huecos, 1);
  assert.equal(puntuar(al, todos(), { capitan: false, formacion: "5-4-1" }).huecos, 1);
});

test("puntuar: un titular que Mister no lista puntúa 0 y su suplente entra si su partido acabó", () => {
  const pts = todos({ 12: jugo(6) });
  delete pts[3];
  const estados = { [EQ[3]]: { acabado: true, empezado: true } };
  const r = puntuar(once(), pts, { capitan: false, estados });
  assert.equal(r.detalle.find(d => d.id === 3).quien, 12);
  assert.equal(r.total, 10 * 2 + 6);
});

test("puntuar: un titular sin datos ni estado de partido puntúa 0 y no se sustituye", () => {
  const pts = todos({ 12: jugo(6) });
  delete pts[3];
  const r = puntuar(once(), pts, { capitan: false });
  assert.equal(r.detalle.find(d => d.id === 3).quien, 3);
  assert.equal(r.total, 10 * 2);
});

test("puntuar: puntos que llegan como texto o basura no dan NaN", () => {
  const r = puntuar(once(), todos({ 2: jugo("4"), 3: jugo("x"), 4: jugo(undefined) }), { capitan: false });
  assert.ok(Number.isFinite(r.total));
  assert.equal(r.total, 8 * 2 + 4);
});

// ---------- alineacionValida (comodín) ----------
// Fija de 4 titulares de ejemplo: PT 1, DF 2, MC 6, DL 10; banquillo DF 3 y MC 7; capitán 10.
const fija = () => ({
  titulares: [1, 2, 6, 10], banquillo: [3, 7], capitan: 10, plantilla: [1, 2, 3, 6, 7, 10, 11],
  posiciones: { 1: 1, 2: 2, 3: 2, 6: 3, 7: 3, 10: 4, 11: 4 }
});

test("comodín: sin alineación fijada vale la que llega", () => {
  const al = { titulares: [1, 2] };
  assert.equal(alineacionValida(al, null), al);
  assert.equal(alineacionValida(al, undefined), al);
});

test("comodín: si los titulares no cambian vale la fijada aunque cambien banquillo o capitán", () => {
  const f = fija();
  const r = alineacionValida({ titulares: [1, 2, 6, 10], banquillo: [], capitan: 2 }, f);
  assert.deepEqual(r, f);
  assert.equal(r.capitan, 10);
});

test("comodín: un cambio del mismo puesto entra y el suplente sale del banquillo", () => {
  const r = alineacionValida({ titulares: [1, 3, 6, 10] }, fija());
  assert.deepEqual(r.titulares, [1, 3, 6, 10]);
  assert.deepEqual(r.banquillo, [7]);
  assert.equal(r.capitan, 10, "el capitán sigue si no es el que sale");
});

test("comodín: cambiar al capitán deja la jornada sin capitán", () => {
  const r = alineacionValida({ titulares: [1, 2, 6, 11] }, fija());
  assert.deepEqual(r.titulares, [1, 2, 6, 11]);
  assert.equal(r.capitan, null);
});

test("comodín: el que entra ocupa el hueco del que sale, en el mismo orden", () => {
  const r = alineacionValida({ titulares: [7, 1, 2, 10] }, fija());
  assert.deepEqual(r.titulares, [1, 2, 7, 10]);
});

test("comodín: dos cambios a la vez se ignoran", () => {
  const f = fija();
  assert.deepEqual(alineacionValida({ titulares: [1, 3, 7, 10] }, f).titulares, f.titulares);
});

test("comodín: un cambio de otro puesto se ignora", () => {
  const f = fija();
  assert.deepEqual(alineacionValida({ titulares: [1, 7, 6, 10] }, f).titulares, f.titulares);
});

test("comodín: un jugador que no es de la plantilla se ignora", () => {
  const f = fija();
  assert.deepEqual(alineacionValida({ titulares: [1, 99, 6, 10] }, f).titulares, f.titulares);
});

test("comodín: un titular de menos o de más se ignora", () => {
  const f = fija();
  assert.deepEqual(alineacionValida({ titulares: [1, 2, 6] }, f).titulares, f.titulares);
  assert.deepEqual(alineacionValida({ titulares: [1, 2, 6, 10, 3] }, f).titulares, f.titulares);
});

test("comodín: un jugador repetido para sacar al otro se ignora", () => {
  const f = fija();
  assert.deepEqual(alineacionValida({ titulares: [1, 2, 2, 10] }, f).titulares, f.titulares);
});

test("comodín: no toca la copia fijada", () => {
  const f = fija();
  const copia = JSON.parse(JSON.stringify(f));
  alineacionValida({ titulares: [1, 3, 6, 10] }, f);
  assert.deepEqual(f, copia);
});

test("comodín: sin alineación o sin titulares vale la fijada y no lanza error", () => {
  const f = fija();
  assert.deepEqual(alineacionValida(undefined, f), f);
  assert.deepEqual(alineacionValida(null, f), f);
  assert.deepEqual(alineacionValida({}, f).titulares, f.titulares);
  assert.deepEqual(alineacionValida({ titulares: "hack" }, f).titulares, f.titulares);
});

// ---------- sanearAlineacion ----------
test("sanear: formación desconocida pasa a 4-4-2", () => {
  assert.equal(sanearAlineacion({ formacion: "9-9-9" }, [], posDe).formacion, "4-4-2");
  assert.equal(sanearAlineacion(undefined, [], posDe).formacion, "4-4-2");
  assert.equal(sanearAlineacion({ formacion: "3-5-2" }, [], posDe).formacion, "3-5-2");
});

test("sanear: respeta el máximo de cada puesto de la formación elegida", () => {
  const propios = [1, 2, 3, 4, 5, 6, 10, 11];
  const a = sanearAlineacion({ formacion: "3-5-2", titulares: [1, 2, 3, 4, 5, 6, 10, 11] }, propios, posDe);
  assert.deepEqual(a.titulares, [1, 2, 3, 4, 6, 10, 11], "el cuarto defensa sobra en un 3-5-2");
});

test("sanear: los datos que no son listas se tratan como vacíos", () => {
  const a = sanearAlineacion({ titulares: "1,2", banquillo: { 0: 3 } }, [1, 2, 3], posDe);
  assert.deepEqual(a.titulares, []);
  assert.deepEqual(a.banquillo, []);
});

test("sanear: un jugador no puede ser titular y suplente a la vez", () => {
  const a = sanearAlineacion({ titulares: [1, 2], banquillo: [2, 3] }, [1, 2, 3], posDe);
  assert.deepEqual(a.titulares, [1, 2]);
  assert.deepEqual(a.banquillo, [3]);
});

test("sanear: el banquillo se corta en 5", () => {
  const a = sanearAlineacion({ titulares: [], banquillo: [2, 3, 4, 5, 12, 13, 14] }, [2, 3, 4, 5, 12, 13, 14], posDe);
  assert.equal(a.banquillo.length, 5);
});

test("sanear: el capitán tiene que ser titular", () => {
  const propios = [1, 2, 12];
  assert.equal(sanearAlineacion({ titulares: [1, 2], capitan: 2 }, propios, posDe).capitan, 2);
  assert.equal(sanearAlineacion({ titulares: [1, 2], banquillo: [12], capitan: 12 }, propios, posDe).capitan, null);
  assert.equal(sanearAlineacion({ titulares: [1, 2] }, propios, posDe).capitan, null);
});

test("sanear: un titular que ya no es tuyo se quita, y con él la capitanía", () => {
  const a = sanearAlineacion({ titulares: [1, 2], capitan: 2 }, [1], posDe);
  assert.deepEqual(a.titulares, [1]);
  assert.equal(a.capitan, null);
});

test("sanear: un jugador de puesto desconocido no puede ser titular", () => {
  const a = sanearAlineacion({ titulares: [1, 77] }, [1, 77], posDe);
  assert.deepEqual(a.titulares, [1]);
});

test("sanear: una alineación ya válida queda igual y no se cambia la original", () => {
  const original = { formacion: "4-4-2", titulares: [...TIT], banquillo: [12, 13, 14], capitan: 10 };
  const copia = JSON.parse(JSON.stringify(original));
  const a = sanearAlineacion(original, [...TIT, 12, 13, 14], posDe);
  assert.deepEqual(a, copia);
  assert.deepEqual(original, copia);
});

test("sinJugador: sale del once, del banquillo y de la capitanía", async () => {
  const { sinJugador } = await import("../../shared/reglas.js");
  const al = { formacion: "4-4-2", titulares: [1, 2], banquillo: [3], capitan: 2 };
  assert.deepEqual(sinJugador(al, 2), { formacion: "4-4-2", titulares: [1], banquillo: [3], capitan: null });
  assert.deepEqual(sinJugador(al, 3).banquillo, []);
  assert.equal(sinJugador(undefined, 1), undefined);
  assert.deepEqual(sinJugador({ titulares: "x", banquillo: 3, capitan: null }, 1), { titulares: [], banquillo: [], capitan: null });
});

test("intercambiar: el capitán que sale del once pasa la capitanía al que entra", async () => {
  const { intercambiar, recortarOnce } = await import("../../src/lib/alinear.js");
  const r = intercambiar({ titulares: [1, 2], banquillo: [3], capitan: 2 }, 2, 3);
  assert.deepEqual(r, { titulares: [1, 3], banquillo: [2], capitan: 3 });
  const pos = { 1: 1, 2: 2, 3: 2, 4: 2, 5: 2, 6: 2 };
  assert.deepEqual(recortarOnce([1, 2, 3, 4, 5, 6], "3-4-3", id => pos[id]), [1, 2, 3, 4]);
});

// ---------- siguienteJornada (para qué jornada vale el once guardado) ----------
const partidos = (...ts) => ({ partidos: ts.map(t => ({ ts: t })) });

test("siguiente jornada: antes de empezar es la actual", () => {
  assert.equal(siguienteJornada({ numero: 18, ...partidos(200, 300) }, { 19: partidos(900) }, 0, 100).numero, 18);
});

test("siguiente jornada: con la actual en juego es la que viene", () => {
  const r = siguienteJornada({ numero: 18, ...partidos(50, 300) }, { 18: partidos(50), 19: partidos(900), 20: partidos(1500) }, 0, 100);
  assert.equal(r.numero, 19);
  assert.equal(r.inicio, 900);
});

test("siguiente jornada: un adelantado que empieza antes manda, como al fijar el once", () => {
  assert.equal(siguienteJornada({ numero: 18, ...partidos(50) }, { 19: partidos(900), 25: partidos(400, 5000) }, 0, 100).numero, 25);
});

test("siguiente jornada: sin calendario o ya todo empezado no hay ninguna", () => {
  assert.equal(siguienteJornada(undefined, undefined, 0, 100), null);
  assert.equal(siguienteJornada({ numero: 38, ...partidos(50) }, {}, 0, 100), null);
});

// ---------- equiposVisibles (qué once se ve de cada uno) ----------
const equipos = { Yo: { alineacion: { titulares: [1] } }, Rival: { total: 5, alineacion: { titulares: [2] } } };
const enJuego = { cerrada: false, alineaciones: { Yo: { titulares: [8] }, Rival: { titulares: [9] } } };

test("once visible: en juego, del rival se ve el fijado y del tuyo el guardado", () => {
  const r = equiposVisibles(equipos, enJuego, "Yo");
  assert.deepEqual(r.Rival, { total: 5, alineacion: { titulares: [9] } });
  assert.deepEqual(r.Yo.alineacion.titulares, [1]);
});

test("once visible: sin jornada en juego se ve el guardado", () => {
  assert.equal(equiposVisibles(equipos, null, "Yo"), equipos);
  assert.equal(equiposVisibles(equipos, { ...enJuego, cerrada: true }, "Yo"), equipos);
});

// ---------- cambiarFormacion ----------
test("cambiar de formación y volver devuelve a los que salieron, con su capitanía", () => {
  const ida = cambiarFormacion({ titulares: TIT, capitan: 9 }, SIN_APARTADOS, "4-3-3", posDe, () => true);
  assert.equal(ida.titulares.includes(9), false);
  assert.equal(ida.capitan, null);
  const vuelta = cambiarFormacion(ida, ida.apartados, "4-4-2", posDe, () => true);
  assert.deepEqual([...vuelta.titulares].sort((a, b) => a - b), TIT);
  assert.equal(vuelta.capitan, 9);
  assert.deepEqual(vuelta.apartados, SIN_APARTADOS);
});

test("el apartado no vuelve si su hueco ya está ocupado, ni si ya no puede", () => {
  const ida = cambiarFormacion({ titulares: TIT, capitan: 10 }, SIN_APARTADOS, "4-3-3", posDe, () => true);
  const ocupado = cambiarFormacion({ titulares: [...ida.titulares.filter(id => id !== 8), 13], capitan: 10 }, ida.apartados, "4-4-2", posDe, () => true);
  assert.equal(ocupado.titulares.includes(13), true);
  assert.equal(ocupado.titulares.filter(id => posDe(id) === 3).length, 4);
  assert.equal(ocupado.capitan, 10);
  const vendido = cambiarFormacion(ida, ida.apartados, "4-4-2", posDe, id => id !== 9);
  assert.equal(vendido.titulares.includes(9), false);
});

test("al apartado que mueves a mano no se le vuelve a meter en el once", () => {
  const ida = cambiarFormacion({ titulares: TIT, capitan: 9 }, SIN_APARTADOS, "4-3-3", posDe, () => true);
  const vuelta = cambiarFormacion(ida, olvidarApartados(ida.apartados, [9]), "4-4-2", posDe, () => true);
  assert.equal(vuelta.titulares.includes(9), false);
  assert.equal(vuelta.capitan, null);
});
