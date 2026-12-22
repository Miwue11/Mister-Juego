// Pruebas del cambio de código de una liga (sync/lib/traslado.mjs) en el emulador, con datos inventados.
import { after, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import admin from "firebase-admin";
import { leerLiga, trasladarLiga } from "../lib/traslado.mjs";

if (!process.env.FIRESTORE_EMULATOR_HOST) throw new Error("solo contra el emulador");
admin.initializeApp({ projectId: "demo-liguilla" });
const db = admin.firestore();
const V = "VIEJA2";
const LIGA = { nombre: "Prueba", codigo: V, creador: "Ana", admins: ["Ana"], uids: ["a1", "a2", "b1"], invitacion: "FICHAFICHAFICHA1234",
  miembros: { Ana: { uids: ["a1", "a2"], admin: true, pin: true, color: "x" }, "José Luis": { uids: ["b1"], admin: false, pin: true } } };
const datos = {
  "claves/Ana": { h: "f".repeat(64), creada: admin.firestore.Timestamp.fromMillis(1234567) }, "juego/config": { estado: "activa", desdeJornada: 3 },
  "juegoSaldos/Ana": { saldo: 12345678 }, "juegoSaldos/José Luis": { saldo: -5 }, "juegoEquipos/Ana": { total: 70, alineacion: { titulares: [1, 2] } }
};
for (let i = 0; i < 450; i++) datos[`juegoMovs/m${i}`] = { member: "Ana", cantidad: i, ts: i };

beforeEach(async () => {
  for (const c of ["ligas", "usuarios", "invitaciones"]) await db.recursiveDelete(db.collection(c));
  await db.doc("ligas/" + V).set(LIGA);
  const b = db.batch();
  for (const [r, d] of Object.entries(datos)) b.set(db.doc(`ligas/${V}/${r}`), d);
  b.set(db.doc(`ligas/${V}/intentos/Ana`), { uid: "a1" });
  b.set(db.doc("usuarios/a1"), { ligas: ["OTRA22", V], ligasSinAvisos: [V], tokens: ["t"] });
  b.set(db.doc("usuarios/a2"), { ligas: [] });
  b.set(db.doc("usuarios/curioso"), { ligas: [V] });
  b.set(db.doc("invitaciones/FICHAFICHAFICHA1234"), { codigo: V });
  await b.commit();
});
after(() => admin.app().delete());

test("pasa la liga entera al código nuevo y borra la vieja", async () => {
  const r = await trasladarLiga(db, V);
  assert.match(r.nuevo, /^[A-Z0-9]{6}$/);
  assert.equal(r.documentos, Object.keys(datos).length);
  const { invitacion, ...resto } = LIGA;
  assert.deepEqual((await db.doc("ligas/" + r.nuevo).get()).data(), { ...resto, codigo: r.nuevo, salPin: V });
  assert.deepEqual(await leerLiga(db.doc("ligas/" + r.nuevo)), datos);
  assert.equal((await db.doc("ligas/" + V).get()).exists, false);
  assert.equal((await db.doc("ligas/" + V).listCollections()).length, 0);
  assert.equal((await db.collection("invitaciones").get()).size, 0);
});

test("cada móvil de la liga sabe a dónde ir; quien solo tenía el código no recibe el nuevo", async () => {
  const { nuevo } = await trasladarLiga(db, V);
  const u = async id => (await db.doc("usuarios/" + id).get()).data();
  assert.deepEqual(await u("a1"), { ligas: ["OTRA22", nuevo], ligasSinAvisos: [nuevo], tokens: ["t"], traslados: { [V]: nuevo } });
  assert.deepEqual(await u("a2"), { ligas: [nuevo], traslados: { [V]: nuevo } });
  assert.deepEqual(await u("b1"), { ligas: [nuevo], traslados: { [V]: nuevo } });
  assert.deepEqual(await u("curioso"), { ligas: [] });
});

test("congelada mientras se copia; si algo falla, queda como estaba y sin copias a medias", async () => {
  await assert.rejects(trasladarLiga(db, V, { alCopiar: async ref => {
    const l = (await ref.get()).data();
    assert.deepEqual([l.uids, l.miembros.Ana.uids], [[], []]);
    throw new Error("corte");
  } }), /corte/);
  assert.deepEqual((await db.doc("ligas/" + V).get()).data(), LIGA);
  assert.deepEqual((await db.collection("ligas").listDocuments()).map(d => d.id), [V]);
  assert.deepEqual((await db.doc("usuarios/a1").get()).data().ligas, ["OTRA22", V]);
});

test("si alguien toca la liga entre medias, no se cambia nada", async () => {
  await assert.rejects(trasladarLiga(db, V, { alCopiar: ref => ref.update({ "miembros.Nuevo": { uids: ["z"] } }) }));
  const l = (await db.doc("ligas/" + V).get()).data();
  assert.deepEqual(l.miembros.Ana.uids, ["a1", "a2"]);
  assert.deepEqual(l.miembros.Nuevo.uids, ["z"]);
  assert.equal(l.traslado, undefined);
});

test("una liga que quedó congelada por un corte se puede volver a cambiar, y dos cambios conservan la sal del PIN", async () => {
  const { uids, miembros } = LIGA;
  await db.doc("ligas/" + V).set({ ...LIGA, uids: [], miembros: { Ana: { ...miembros.Ana, uids: [] }, "José Luis": { ...miembros["José Luis"], uids: [] } },
    traslado: { uids, miembros: { Ana: ["a1", "a2"], "José Luis": ["b1"] }, ts: 1 } });
  const uno = await trasladarLiga(db, V);
  const dos = await trasladarLiga(db, uno.nuevo);
  const l = (await db.doc("ligas/" + dos.nuevo).get()).data();
  assert.deepEqual([l.uids, l.miembros, l.salPin, l.traslado], [uids, miembros, V, undefined]);
});
