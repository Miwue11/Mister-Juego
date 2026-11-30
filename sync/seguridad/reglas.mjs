// Reglas de Firestore en producción. Modos:
//   ver      → enseña la versión publicada (sin cambiar nada)
//   migrar   → añade a cada liga la lista «uids» que usan las reglas nuevas
//   publicar → migra y publica ../../firestore.rules
// No imprime credenciales.
import { readFileSync } from "node:fs";
import admin from "firebase-admin";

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
  for (const d of ligas.docs) {
    const uids = [...new Set(Object.values(d.data().miembros || {}).flatMap(m => m.uids || []))];
    const antes = d.data().uids || [];
    if (uids.length !== antes.length || uids.some(u => !antes.includes(u))) {
      await d.ref.update({ uids });
      console.log(`Liga ${d.id}: ${uids.length} móviles apuntados`);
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
