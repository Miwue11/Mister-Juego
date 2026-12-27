// Pruebas de los onces fijados con la foto del inicio del partido: un clausulazo, una venta o un fichaje hechos entre el primer
// partido y la pasada del árbitro no cambian el once ni los puntos de esa jornada. Sin base de datos real.
import { test } from "node:test";
import assert from "node:assert/strict";
import { fijarAlineaciones } from "../arbitro/jornada/alineaciones.mjs";
import { tick } from "../arbitro/base.mjs";

const MIN = 60e3, PUESTOS = [1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4];
const ids = letra => PUESTOS.map((_, i) => `${letra}${i}`);
const copia = x => JSON.parse(JSON.stringify(x));

// Dos equipos completos al empezar la jornada (fichajes, onces y saldos).
function liga() {
  const fichajes = {}, equipos = {}, poolById = {};
  for (const [m, letra] of [["Ana", "a"], ["Beto", "b"]]) {
    ids(letra).forEach((id, i) => { fichajes[id] = { dueno: m, cesion: null }; poolById[id] = { id, n: id, pos: PUESTOS[i], eq: 1, v: 1e6 }; });
    equipos[m] = { inicio: "vacio", saldo: 0, alineacion: { formacion: "4-4-2", titulares: ids(letra), banquillo: [], capitan: letra + 9 } };
  }
  return { fichajes, equipos, poolById };
}
// Beto clausula a a9 (titular y capitán de Ana) después de empezar.
function clausular(s, fecha, extra = {}) {
  s.fichajes.a9 = { dueno: "Beto", cesion: null, origen: "clausulazo", anterior: "Ana", fecha, ...extra };
  s.equipos.Ana.alineacion = { ...s.equipos.Ana.alineacion, titulares: ids("a").filter(x => x !== "a9"), capitan: null };
}
// Fija los onces con el partido empezado hace `hace` ms. Devuelve las alineaciones escritas.
async function fijar(ahora, hace, foto, config = {}) {
  tick();
  let escrito = null;
  const doc = ruta => ({ ruta, get: async () => ({ exists: false }) });
  const db = { doc, collection: () => ({ doc: () => ({}) }), batch: () => ({ set: (r, d) => { if (r.ruta?.startsWith("juegoJornadas/")) escrito = d; }, commit: async () => {} }) };
  const s = { ...ahora, ajuste: {}, config: { desdeJornada: 1, ...config }, actual: { numero: 18, partidos: [{ ts: Date.now() - hace }] } };
  await fijarAlineaciones(db, s, s.actual, async () => { if (!foto) throw new Error("sin foto"); return { ...copia(foto), saldos: {} }; });
  return escrito.alineaciones;
}

test("un clausulazo recién empezado el partido no toca los onces de esa jornada", async () => {
  const antes = liga(), ahora = copia(antes);
  clausular(ahora, Date.now() - 5 * MIN);
  const al = await fijar(ahora, 12 * MIN, antes);
  assert.deepEqual(al, await fijar(antes, 12 * MIN, antes), "igual que sin clausulazo");
  assert.equal(al.Ana.capitan, "a9");
  assert.ok(!al.Beto.plantilla.includes("a9"));
});

test("vender a un titular o completar el once automático tampoco lo cambia", async () => {
  const antes = liga(), ahora = copia(antes);
  delete ahora.fichajes.a3;
  ahora.equipos.Ana.alineacion.titulares = ids("a").filter(x => x !== "a3");
  assert.deepEqual((await fijar(ahora, 12 * MIN, antes, { onceAuto: true })).Ana.titulares, ids("a"));
});

test("si el árbitro llega más de 1 h tarde, deshace los clausulazos hechos desde el inicio", async () => {
  const antes = liga(), ahora = copia(antes);
  clausular(ahora, Date.now() - 80 * MIN, { alInicio: { de: "Ana", puesto: "titulares", capitan: true } });
  const al = await fijar(ahora, 90 * MIN, null);
  assert.deepEqual([...al.Ana.titulares].sort(), ids("a").sort());
  assert.equal(al.Ana.capitan, "a9");
  assert.ok(!al.Beto.plantilla.includes("a9"));
});

test("un clausulazo de antes de la jornada sí cuenta", async () => {
  const antes = liga();
  clausular(antes, Date.now() - 48 * 60 * MIN);
  for (const [hace, foto] of [[12 * MIN, antes], [90 * MIN, null]]) {
    const al = await fijar(antes, hace, foto);
    assert.ok(al.Beto.plantilla.includes("a9") && !al.Ana.titulares.includes("a9"));
  }
});

test("quien se fue ya no sale, y quien aún no tenía jugadores va con los de ahora", async () => {
  const antes = liga(), ahora = copia(antes);
  delete ahora.equipos.Beto;
  antes.equipos.Beto = undefined;
  assert.deepEqual(Object.keys(await fijar(ahora, 12 * MIN, antes)), ["Ana"]);
  const vacia = { equipos: { Ana: { inicio: "aleatorio", alineacion: {} } }, fichajes: {} };
  assert.equal((await fijar(liga(), 12 * MIN, vacia)).Ana.titulares.length, 11);
});

// Fija con un once preparado aparte y devuelve lo fijado y lo que se escribe en la base.
async function fijarConBorrador(s0, hace) {
  tick();
  let escrito = null;
  const ops = [];
  const db = { doc: ruta => ({ ruta, get: async () => ({ exists: false }) }), collection: () => ({ doc: () => ({}) }),
    batch: () => ({ set: (r, d) => { if (r.ruta?.startsWith("juegoJornadas/")) escrito = d; }, update: (r, d) => ops.push(["update", r.ruta, d]), delete: r => ops.push(["delete", r.ruta]), commit: async () => {} }) };
  const s = { ...s0, ajuste: {}, config: { desdeJornada: 1, onceAuto: false, capitanAuto: false }, actual: { numero: 19, partidos: [{ ts: Date.now() - hace }] } };
  await fijarAlineaciones(db, s, s.actual, async () => ({ ...copia(s0), saldos: {} }));
  return { al: escrito.alineaciones, ops, s };
}

test("el once preparado aparte es el que se fija, y entonces se hace público y se borra", async () => {
  const s0 = liga();
  s0.equipos.Ana.borrador = { formacion: "3-4-3", titulares: ["a0", "a1", "a2", "a3", "a5", "a6"], banquillo: ["a4"], capitan: "a1" };
  const { al, ops, s } = await fijarConBorrador(s0, 5 * MIN);
  assert.equal(al.Ana.formacion, "3-4-3");
  assert.deepEqual(al.Ana.titulares, ["a0", "a1", "a2", "a3", "a5", "a6"]);
  assert.equal(al.Beto.formacion, "4-4-2", "sin borrador vale el público");
  assert.deepEqual(ops.filter(o => o[1].endsWith("/Ana")).map(o => o.slice(0, 2)), [["update", "juegoEquipos/Ana"], ["delete", "juegoBorradores/Ana"]]);
  assert.ok(!ops.some(o => o[1].endsWith("/Beto")));
  assert.equal(s.equipos.Ana.borrador, undefined);
});

test("un jugador vendido, cedido o perdido por cláusula no entra desde el once preparado", async () => {
  const s0 = liga();
  s0.equipos.Ana.borrador = { formacion: "4-4-2", titulares: ids("a"), banquillo: [], capitan: "a9" };
  delete s0.fichajes.a1;                                                                   // vendido
  s0.fichajes.a2 = { dueno: "Ana", cesion: { a: "Beto", hasta: Date.now() + 864e5 } };      // cedido
  s0.fichajes.a9 = { dueno: "Beto", cesion: null, origen: "clausulazo", fecha: 1 };         // clausulado
  const { al, ops } = await fijarConBorrador(s0, 5 * MIN);
  for (const id of ["a1", "a2", "a9"]) assert.ok(!al.Ana.titulares.includes(id), id);
  assert.equal(al.Ana.capitan, null);
  assert.ok(!ops.find(o => o[1] === "juegoEquipos/Ana")[2].alineacion.titulares.includes("a9"));
});

test("si la pasada se corta al guardar, no queda nada a medias y la siguiente lo completa", async () => {
  tick();
  const s0 = liga();
  s0.equipos.Ana.borrador = { formacion: "4-4-2", titulares: ids("a"), banquillo: [], capitan: "a1" };
  const docs = new Map();
  let cortes = 1;
  const db = { doc: ruta => ({ ruta, get: async () => ({ exists: docs.has(ruta), data: () => docs.get(ruta) }) }), collection: () => ({ doc: () => ({}) }),
    batch: () => { const cola = []; return { set: (r, d) => cola.push([r.ruta, d]), update: (r, d) => cola.push([r.ruta, d]), delete: r => cola.push([r.ruta, null]),
      commit: async () => { if (cortes-- > 0) throw new Error("corte"); for (const [ruta, d] of cola) docs.set(ruta, d); } }; } };
  const actual = { numero: 19, partidos: [{ ts: Date.now() - 5 * MIN }] };
  const pasada = () => fijarAlineaciones(db, { ...copia(s0), ajuste: {}, config: { desdeJornada: 1, onceAuto: false, capitanAuto: false }, actual }, actual,
    async () => ({ ...copia(s0), saldos: {} }));
  await assert.rejects(pasada, /corte/);
  assert.equal(docs.size, 0);
  await pasada();
  assert.equal(docs.get("juegoJornadas/19").alineaciones.Ana.capitan, "a1");
  assert.equal(docs.get("juegoEquipos/Ana").alineacion.capitan, "a1");
  assert.equal(docs.get("juegoBorradores/Ana"), null, "el borrador se borra en el mismo lote");
});
