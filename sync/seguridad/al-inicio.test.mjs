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
  const doc = () => ({ get: async () => ({ exists: false }), set: async d => { escrito = d; } });
  const db = { doc, collection: () => ({ doc: () => ({}) }), batch: () => ({ set() {}, commit: async () => {} }) };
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
