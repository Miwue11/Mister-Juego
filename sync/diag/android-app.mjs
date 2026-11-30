// Registra la app Android en Firebase y prepara el grupo "amigos" de App Distribution.
// No imprime credenciales: solo códigos de estado, ids públicos y mensajes de error.
import admin from "firebase-admin";

const PROYECTO = "clausulas-mister";
const NUMERO = "956715874775";
const PAQUETE = "io.github.miwue11.laliguilla";

const sa = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
const { access_token: token } = await admin.credential.cert(sa).getAccessToken();
const H = { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };

async function api(metodo, url, cuerpo) {
  const r = await fetch(url, { method: metodo, headers: H, body: cuerpo ? JSON.stringify(cuerpo) : undefined });
  const t = await r.text();
  let j; try { j = JSON.parse(t); } catch { j = { texto: t.slice(0, 300) }; }
  console.log(metodo, url.replace(/\?.*/, ""), "→", r.status, r.ok ? "" : JSON.stringify(j.error?.message || j).slice(0, 300));
  return { ok: r.ok, j };
}

const FB = `https://firebase.googleapis.com/v1beta1/projects/${PROYECTO}`;
let { ok, j } = await api("GET", `${FB}/androidApps`);
let app = ok && (j.apps || []).find(a => a.packageName === PAQUETE);
if (ok && !app) {
  const c = await api("POST", `${FB}/androidApps`, { packageName: PAQUETE, displayName: "La Liguilla" });
  if (c.ok) {
    for (let i = 0; i < 20 && !app; i++) {
      await new Promise(r => setTimeout(r, 3000));
      const op = await api("GET", `https://firebase.googleapis.com/v1beta1/${c.j.name}`);
      if (op.j.done) app = op.j.response;
    }
  }
}
console.log("APP_ID=" + (app?.appId || "(no)"));

const AD = `https://firebaseappdistribution.googleapis.com/v1/projects/${NUMERO}`;
const g = await api("GET", `${AD}/groups`);
if (g.ok && !(g.j.groups || []).some(x => x.name.endsWith("/groups/amigos"))) {
  await api("POST", `${AD}/groups?groupId=amigos`, { displayName: "Amigos" });
}
