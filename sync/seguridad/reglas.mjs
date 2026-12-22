// Reglas de Firestore en producción. Modos:
//   ver      → enseña la versión publicada (sin cambiar nada)
//   migrar   → añade a cada liga la lista «uids» que usan las reglas nuevas
//   publicar → migra y publica ../../firestore.rules
// No imprime credenciales.
import { readFileSync } from "node:fs";
import admin from "firebase-admin";
import { valorJuego } from "../../shared/reglas.js";
import { aliasLiga, protegerRegistro } from "../lib/registro.mjs";

protegerRegistro();
const PROYECTO = "clausulas-mister";
const modo = process.argv[2] || "ver";
const sa = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
admin.initializeApp({ credential: admin.credential.cert(sa) });
const db = admin.firestore();
const { access_token: token } = await admin.app().options.credential.getAccessToken();
const R = `https://firebaserules.googleapis.com/v1/projects/${PROYECTO}`;
async function api(metodo, url, cuerpo) {
  const r = await fetch(url, { method: metodo, headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: cuerpo && JSON.stringify(cuerpo) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`${metodo} ${url.replace(R, "")} → ${r.status} ${j.error?.message || ""}`);
  return j;
}

const rel = await api("GET", `${R}/releases/cloud.firestore`);
console.log("Publicadas ahora:", rel.rulesetName, rel.updateTime);
if (modo === "ver") {
  const rs = await api("GET", `https://firebaserules.googleapis.com/v1/${rel.rulesetName}`);
  console.log(rs.source.files.map(f => f.content).join("\n"));
}

if (modo === "migrar" || modo === "publicar") {
  const ligas = await db.collection("ligas").get();
  const pool = (await db.doc("pool/actual").get()).data()?.jugadores || [];
  for (const d of ligas.docs) {
    const miembros = d.data().miembros || {};
    const uids = [...new Set(Object.values(miembros).flatMap(m => m.uids || []))];
    const admins = Object.entries(miembros).filter(([, m]) => m.admin).map(([n]) => n);
    const antes = d.data().uids || [];
    if (uids.length !== antes.length || uids.some(u => !antes.includes(u)) || JSON.stringify(admins) !== JSON.stringify(d.data().admins || [])) {
      await d.ref.update({ uids, admins });
      console.log(`${aliasLiga(d.id)}: ${uids.length} móviles, ${admins.length} admins`);
    }
    // Saldo privado: el que aún esté dentro del equipo pasa a juegoSaldos/{nombre}.
    for (const e of (await d.ref.collection("juegoEquipos").get()).docs) {
      if (!("saldo" in e.data())) continue;
      await db.runTransaction(async t => {
        const ed = await t.get(e.ref);
        if (!ed.exists || !("saldo" in ed.data())) return;
        const sr = d.ref.collection("juegoSaldos").doc(e.id);
        const sv = await t.get(sr);
        t.set(sr, { saldo: (sv.exists ? +sv.data().saldo || 0 : 0) + (+ed.data().saldo || 0) }, { merge: true });
        t.update(e.ref, { saldo: admin.firestore.FieldValue.delete() });
      });
      console.log(`${aliasLiga(d.id)}: saldo de un equipo pasado a privado`);
    }
    // Valor publicado de cada jugador (lo usan las reglas para comprobar precios).
    const vRef = d.ref.collection("juego").doc("valores");
    const ajuste = (await vRef.get()).data()?.ajuste || {};
    await vRef.set({ valor: Object.fromEntries(pool.map(p => [String(p.id), valorJuego(p.v, ajuste[p.id])])), valorFecha: Date.now() }, { merge: true });
    // Jugadores puestos en venta con la versión anterior: pasan a juegoVentas.
    const merc = (await d.ref.collection("juego").doc("mercado").get()).data();
    for (const i of merc?.items || []) {
      if (!i.vendedor) continue;
      const v = d.ref.collection("juegoVentas").doc(String(i.id));
      if ((await v.get()).exists) continue;
      const r = i.oferta && i.oferta.estado !== "pendiente" ? { respuesta: { estado: i.oferta.estado, ts: i.oferta.resuelta || Date.now() } } : {};
      await v.set({ vendedor: i.vendedor, desde: i.desde || Date.now(), ...r });
      console.log(`${aliasLiga(d.id)}: venta de ${i.id} pasada a juegoVentas`);
    }
  }
  console.log(`${ligas.size} ligas revisadas`);
}

if (modo === "publicar") {
  const content = readFileSync(new URL("../../firestore.rules", import.meta.url), "utf8");
  const nuevo = await api("POST", `${R}/rulesets`, { source: { files: [{ name: "firestore.rules", content }] } });
  await api("PATCH", `${R}/releases/cloud.firestore`, { release: { name: `projects/${PROYECTO}/releases/cloud.firestore`, rulesetName: nuevo.name } });
  console.log("Reglas publicadas:", nuevo.name);
}
