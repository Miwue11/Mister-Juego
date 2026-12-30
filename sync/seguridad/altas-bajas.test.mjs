// Pruebas de los fichajes de invierno y las salidas de LaLiga (shared/reglas/altas-bajas.js, arbitro/{altas,salidas}.mjs).
import { test } from "node:test";
import assert from "node:assert/strict";
import { ALTAS_INICIALES, conAltas, listaFiable, recienLlegados, revisarBajas, CONFIG_INICIAL } from "../../shared/reglas.js";
import { salidas } from "../arbitro/salidas.mjs";
import { valorDe } from "../arbitro/base.mjs";
import { tanda } from "../arbitro/mercado/sorteo.mjs";
import { poolPrueba } from "./datos-prueba.mjs";

const H = 36e5, DIA = 24 * H, ahora = Date.UTC(2027, 0, 10);
const lista = poolPrueba({ n: 500 }).jugadores;

test("la lista solo vale para dar bajas si es de Mister y está entera", () => {
  assert.equal(listaFiable(lista, "mister"), true);
  assert.equal(listaFiable(lista, "futbolfantasy"), false);
  assert.equal(listaFiable(lista.slice(0, 100), "mister"), false);
  assert.equal(listaFiable(lista.slice(0, 420), "mister", { tamano: 500 }), false);
});

test("la primera vez no son todos nuevos, solo los fichajes de invierno conocidos; después, los que aparecen", () => {
  const conInvierno = [...lista, { id: ALTAS_INICIALES.ids[0] }];
  const r = conAltas(null, conInvierno, ahora);
  assert.deepEqual(Object.keys(r.altas), [ALTAS_INICIALES.ids[0]]);
  const r2 = conAltas(r, [...conInvierno, { id: "999999" }], ahora);
  assert.ok(recienLlegados(r2, ahora).has("999999"));
  assert.ok(!recienLlegados(r2, ahora + 31 * DIA).has("999999"));
  assert.equal(conAltas(r2, [...conInvierno, { id: "999999" }], ahora + H), r2);
});

test("una baja se confirma a las 48 h y el que vuelve se olvida", () => {
  const nadie = () => false;
  const a = revisarBajas({}, ["1"], nadie, ahora);
  assert.deepEqual(a.idos, []);
  assert.deepEqual(revisarBajas(a.faltan, ["1"], nadie, ahora + 47 * H).idos, []);
  assert.deepEqual(revisarBajas(a.faltan, ["1"], nadie, ahora + 48 * H).idos, ["1"]);
  assert.deepEqual(revisarBajas(a.faltan, ["1"], () => true, ahora + 48 * H).faltan, {});
});

test("un fichaje barato y sin puntos solo entra en el mercado si es nuevo", () => {
  const s = { pool: [{ id: "1", pos: 3, v: 6e5, pts: 0 }], fichajes: {} };
  assert.equal(tanda(s, new Set(), 4).length, 0);
  assert.equal(tanda({ ...s, nuevos: new Set(["1"]) }, new Set(), 4).length, 1);
});

// Firestore de mentira con transacciones: apunta todo lo que se escribe.
function dbFalsa(col) {
  const escrito = [];
  const busca = ruta => { const i = ruta.lastIndexOf("/"); return (col[ruta.slice(0, i)] || {})[ruta.slice(i + 1)]; };
  const ref = ruta => ({ ruta, get: async () => ({ data: () => busca(ruta) }), set: async d => escrito.push({ ruta, d }) });
  const consulta = (n, f = []) => ({
    where: (k, _o, v) => consulta(n, [...f, [k, v]]),
    get: async () => ({ docs: Object.entries(col[n] || {}).filter(([, d]) => f.every(([k, v]) => d[k] === v)).map(([id, d]) => ({ ref: ref(`${n}/${id}`), data: () => d })) })
  });
  let i = 0;
  const lote = { set: (r, d) => escrito.push({ ruta: r.ruta, d }), update: (r, d) => escrito.push({ ruta: r.ruta, d }), delete: r => escrito.push({ ruta: r.ruta, borrar: true }) };
  const db = { escrito, doc: ref, collection: n => ({ ...consulta(n), doc: () => ref(`${n}/auto${++i}`) }), batch: () => ({ ...lote, commit: async () => {} }) };
  db.raiz = { doc: ref, runTransaction: fn => fn({ ...lote, get: r => r.get() }) };
  return db;
}

// Liga con un jugador ido (el 1), cedido por Ana a Beto, con una oferta aceptada y reservada de Cris.
function escena(faltaDesde) {
  const fichaje = { id: "1", dueno: "Ana", compra: 3e6, cesion: { a: "Beto", hasta: ahora + DIA } };
  const db = dbFalsa({ juegoFichajes: { 1: fichaje }, fichas: { m1: { nombre: "Jugador Uno" } },
    juegoOfertas: { o1: { playerId: "1", estado: "acordada", de: "Cris", a: "Ana", cantidad: 4e6, reservada: true } } });
  const al = () => ({ titulares: ["1"], banquillo: [] });
  const s = { config: CONFIG_INICIAL, pool: lista, poolById: Object.fromEntries(lista.map(p => [p.id, p])), fuentePool: "mister", fechaPool: ahora,
    registro: { conocidos: [], altas: {}, faltan: faltaDesde ? { 1: faltaDesde } : {}, tamano: 500 },
    fichajes: { 1: fichaje }, valores: { valor: { 1: 5e6 } }, ajuste: {}, ventas: {}, mercado: { items: [{ id: "1", vendedor: "Ana" }] },
    equipos: { Ana: { saldo: 1e6, alineacion: al() }, Beto: { saldo: 0, alineacion: al() }, Cris: { saldo: 0 } } };
  return { db, s };
}
const sinRegistro = async fn => { const log = console.log; console.log = () => {}; try { await fn(); } finally { console.log = log; } };

test("el que acaba de faltar se apunta, pero no se toca y conserva su valor", async () => {
  const { db, s } = escena();
  await salidas(db, s);
  assert.deepEqual(db.escrito.map(e => e.ruta), ["pool/registro"]);
  assert.ok(s.fichajes[1]);
  assert.equal(valorDe(s, "1"), 5e6);
});

test("a las 48 h sale de todas partes: el dueño cobra su valor, se devuelve la oferta y se avisa", async () => {
  const { db, s } = escena(ahora - 49 * H);
  await sinRegistro(() => salidas(db, s));
  const movs = db.escrito.filter(e => e.ruta.startsWith("juegoMovs/")).map(e => [e.d.member, e.d.cantidad]);
  assert.deepEqual(movs, [["Cris", 4e6], ["Ana", 5e6]]);
  assert.equal(s.equipos.Cris.saldo, 4e6, "el saldo de la pasada también sube");
  assert.ok(db.escrito.some(e => e.borrar && e.ruta === "juegoFichajes/1"));
  assert.equal(s.fichajes[1], undefined);
  assert.deepEqual(s.mercado.items, []);
  assert.equal(db.escrito.filter(e => e.ruta.startsWith("juegoEquipos/")).length, 2);
  const avisos = db.escrito.filter(e => e.ruta.startsWith("juegoEventos/")).map(e => e.d.para[0]);
  assert.deepEqual(avisos, ["Ana", "Beto"]);
});

test("con la lista incompleta o de respaldo no se quita a nadie", async () => {
  for (const cambio of [{ fuentePool: "futbolfantasy" }, { pool: lista.slice(0, 200) }]) {
    const { db, s } = escena(ahora - 100 * H);
    await salidas(db, { ...s, ...cambio });
    assert.equal(db.escrito.length, 0);
  }
});

test("si se echan atrás de la oferta justo antes de anularla, no se devuelve dos veces", async () => {
  const { db, s } = escena(ahora - 49 * H);
  // La consulta la ve «acordada», pero al leerla dentro de la transacción ya está «pendiente».
  db.raiz.runTransaction = fn => fn({ get: async r => r.ruta.startsWith("juegoOfertas/") ? { data: () => ({ playerId: "1", estado: "pendiente", de: "Cris", cantidad: 4e6, reservada: false }) } : r.get(),
    set: (r, d) => db.escrito.push({ ruta: r.ruta, d }), update: (r, d) => db.escrito.push({ ruta: r.ruta, d }), delete: r => db.escrito.push({ ruta: r.ruta, borrar: true }) });
  await sinRegistro(() => salidas(db, s));
  assert.deepEqual(db.escrito.filter(e => e.ruta.startsWith("juegoMovs/")).map(e => e.d.member), ["Ana"]);
  assert.equal(s.equipos.Cris.saldo, 0);
});
