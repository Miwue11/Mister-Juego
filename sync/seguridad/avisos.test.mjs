// Pruebas de los avisos al móvil (sync/lib/avisos.mjs): a quién avisa el árbitro, ligas silenciadas, tokens muertos
// y eventos viejos o ya avisados. Sin red: Firestore en memoria y el envío de FCM simulado.
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { initializeApp } from "firebase-admin/app";
import { getMessaging } from "firebase-admin/messaging";
import { FieldValue } from "firebase-admin/firestore";
import { avisarEventos, notify } from "../lib/avisos.mjs";

initializeApp({ projectId: "demo-avisos" });

// FCM de mentira: apunta cada envío y contesta según el token (los que empiezan por «muerto» fallan como desinstalados).
const envios = [];
getMessaging().constructor.prototype.sendEachForMulticast = async function (msg) {
  envios.push(msg);
  const responses = msg.tokens.map(t => t.startsWith("muerto") ? { success: false, error: { code: "messaging/registration-token-not-registered" } } : { success: true });
  return { responses, successCount: responses.filter(r => r.success).length, failureCount: responses.filter(r => !r.success).length };
};

// Firestore en memoria: usuarios/{uid} y juegoEventos con where("avisado","==",x).limit(n); apunta cada update.
function dbFalsa({ usuarios = {}, eventos = {} } = {}) {
  const updates = [];
  const refEvento = id => ({ update: async c => { updates.push(["evento", id, c]); Object.assign(eventos[id], c); } });
  return {
    updates,
    doc: path => {
      const uid = path.split("/")[1];
      return { get: async () => ({ exists: uid in usuarios, data: () => usuarios[uid] }), update: async c => { updates.push(["usuario", uid, c]); } };
    },
    collection: () => ({
      where: (_c, _op, v) => ({ limit: n => ({ get: async () => ({ docs: Object.keys(eventos).filter(id => eventos[id].avisado === v).slice(0, n).map(id => ({ id, data: () => eventos[id], ref: refEvento(id) })) }) }) })
    })
  };
}

const liga = { miembros: { ana: { uids: ["u1", "u1b"] }, beto: { uids: ["u2"] }, cris: { uids: ["u3"] } } };
const usuarios = () => ({ u1: { tokens: ["t1"] }, u1b: { tokens: ["t1b"] }, u2: { tokens: ["t2"] }, u3: { tokens: ["t3"] } });
beforeEach(() => { envios.length = 0; });

test("notify: avisa a todos los móviles del miembro, con título, texto, etiqueta y enlace a la pestaña", async () => {
  await notify(dbFalsa({ usuarios: usuarios() }), ["ana"], liga, "ABC", { title: "T", body: "B", tag: "x", tab: "mercado" });
  assert.deepEqual(envios.map(e => e.tokens).sort(), [["t1"], ["t1b"]]);
  assert.deepEqual(envios[0].data, { title: "T", body: "B", tag: "x", url: "https://miwue11.github.io/Mister-Juego/?liga=ABC&tab=mercado" });
});

test("notify: sin pestaña el enlace no lleva tab y sin etiqueta va vacía", async () => {
  await notify(dbFalsa({ usuarios: usuarios() }), ["beto"], liga, "ABC", { title: "T", body: "B" });
  assert.equal(envios[0].data.url, "https://miwue11.github.io/Mister-Juego/?liga=ABC");
  assert.equal(envios[0].data.tag, "");
});

test("notify: un miembro repetido recibe un solo aviso", async () => {
  await notify(dbFalsa({ usuarios: usuarios() }), ["beto", "beto"], liga, "ABC", { title: "T", body: "B" });
  assert.equal(envios.length, 1);
});

test("notify: liga silenciada en ese móvil, sin tokens o usuario inexistente: no se envía nada", async () => {
  const u = usuarios();
  u.u2.ligasSinAvisos = ["ABC"];
  u.u3.tokens = [];
  delete u.u1;
  await notify(dbFalsa({ usuarios: u }), ["ana", "beto", "cris"], liga, "ABC", { title: "T", body: "B" });
  assert.deepEqual(envios.map(e => e.tokens), [["t1b"]]);
});

test("notify: silenciar otra liga no impide los avisos de esta", async () => {
  const u = usuarios();
  u.u2.ligasSinAvisos = ["OTRA"];
  await notify(dbFalsa({ usuarios: u }), ["beto"], liga, "ABC", { title: "T", body: "B" });
  assert.equal(envios.length, 1);
});

test("notify: borra los tokens muertos y conserva los vivos", async () => {
  const db = dbFalsa({ usuarios: { u2: { tokens: ["t2", "muerto1", "muerto2"] } } });
  await notify(db, ["beto"], liga, "ABC", { title: "T", body: "B" });
  const [tipo, uid, cambio] = db.updates[0];
  assert.deepEqual([tipo, uid], ["usuario", "u2"]);
  assert.ok(cambio.tokens.isEqual(FieldValue.arrayRemove("muerto1", "muerto2")));
});

test("notify: sin tokens muertos no escribe nada en el usuario", async () => {
  const db = dbFalsa({ usuarios: usuarios() });
  await notify(db, ["beto"], liga, "ABC", { title: "T", body: "B" });
  assert.equal(db.updates.length, 0);
});

test("notify: si falla el envío a un móvil, los demás reciben su aviso", async () => {
  const proto = getMessaging().constructor.prototype, original = proto.sendEachForMulticast;
  proto.sendEachForMulticast = async function (msg) { if (msg.tokens[0] === "t1") throw new Error("caído"); return original.call(this, msg); };
  try {
    await notify(dbFalsa({ usuarios: usuarios() }), ["ana"], liga, "ABC", { title: "T", body: "B" });
    assert.deepEqual(envios.map(e => e.tokens), [["t1b"]]);
  } finally { proto.sendEachForMulticast = original; }
});

test("avisarEventos: sin «para» avisa a todos menos al autor y marca el evento como avisado", async () => {
  const eventos = { e1: { avisado: false, ts: Date.now(), autor: "ana", titulo: "Fichaje", texto: "Ficha a X", tab: "mercado" } };
  const db = dbFalsa({ usuarios: usuarios(), eventos });
  await avisarEventos(db, liga, "ABC");
  assert.deepEqual(envios.map(e => e.tokens).sort(), [["t2"], ["t3"]]);
  assert.equal(envios[0].data.tag, "e1");
  assert.match(envios[0].data.url, /tab=mercado$/);
  assert.equal(eventos.e1.avisado, true);
});

test("avisarEventos: con «para» solo avisa a esos miembros", async () => {
  const eventos = { e1: { avisado: false, ts: Date.now(), para: ["cris"], titulo: "Hola", texto: "x" } };
  await avisarEventos(dbFalsa({ usuarios: usuarios(), eventos }), liga, "ABC");
  assert.deepEqual(envios.map(e => e.tokens), [["t3"]]);
});

test("avisarEventos: una pestaña rara o ausente cae en «muro»", async () => {
  const eventos = {
    e1: { avisado: false, ts: Date.now(), para: ["cris"], titulo: "A", texto: "x", tab: "../../evil?x" },
    e2: { avisado: false, ts: Date.now(), para: ["cris"], titulo: "B", texto: "x" }
  };
  await avisarEventos(dbFalsa({ usuarios: usuarios(), eventos }), liga, "ABC");
  assert.equal(envios.length, 2);
  for (const e of envios) assert.match(e.data.url, /tab=muro$/);
});

test("avisarEventos: un evento de hace más de 2 días o sin título no se envía, pero se marca como avisado", async () => {
  const eventos = {
    viejo: { avisado: false, ts: Date.now() - 3 * 864e5, para: ["cris"], titulo: "Viejo", texto: "x" },
    sinTitulo: { avisado: false, ts: Date.now(), para: ["cris"], texto: "x" },
    sinDestino: { avisado: false, ts: Date.now(), para: [], titulo: "Nadie", texto: "x" }
  };
  await avisarEventos(dbFalsa({ usuarios: usuarios(), eventos }), liga, "ABC");
  assert.equal(envios.length, 0);
  assert.ok(Object.values(eventos).every(e => e.avisado));
});

test("avisarEventos: los ya avisados no se vuelven a enviar", async () => {
  const eventos = { e1: { avisado: true, ts: Date.now(), para: ["cris"], titulo: "A", texto: "x" } };
  await avisarEventos(dbFalsa({ usuarios: usuarios(), eventos }), liga, "ABC");
  assert.equal(envios.length, 0);
});

test("avisarEventos: el autor que además está en «para» no se excluye (solo se excluye cuando no hay «para»)", async () => {
  const eventos = { e1: { avisado: false, ts: Date.now(), autor: "cris", para: ["cris"], titulo: "A", texto: "x" } };
  await avisarEventos(dbFalsa({ usuarios: usuarios(), eventos }), liga, "ABC");
  assert.equal(envios.length, 1);
});
