// Limita la clave web de Firebase (la que va en la app) a las webs de la liga.
// modo ver: enseña las claves y sus límites · modo limitar: pone el límite de webs a la clave de la app.
// La clave nunca se imprime: se compara aquí con la de src/config/firebase.js.
import { readFileSync } from "node:fs";
import admin from "firebase-admin";

const MODO = process.argv[2] || "ver";
const WEBS = ["https://miwue11.github.io/*", "https://clausulas-mister.firebaseapp.com/*", "https://clausulas-mister.web.app/*"];
const sa = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
admin.initializeApp({ credential: admin.credential.cert(sa) });
const { access_token: token } = await admin.app().options.credential.getAccessToken();
const api = async (url, metodo = "GET", cuerpo) => {
  const r = await fetch(url, { method: metodo, headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: cuerpo && JSON.stringify(cuerpo) });
  const t = await r.text();
  if (!r.ok) throw new Error(`${metodo} ${url.replace(/key=[^&]+/, "key=…")} → ${r.status} ${t.slice(0, 400)}`);
  return t ? JSON.parse(t) : {};
};
const laDeLaApp = readFileSync(new URL("../../src/config/firebase.js", import.meta.url), "utf8").match(/apiKey:\s*"([^"]+)"/)[1];

const base = `https://apikeys.googleapis.com/v2/projects/${sa.project_id}/locations/global/keys`;
const { keys = [] } = await api(base);
let objetivo = null;
for (const k of keys) {
  const { keyString } = await api(`https://apikeys.googleapis.com/v2/${k.name}/keyString`);
  const es = keyString === laDeLaApp;
  if (es) objetivo = k;
  console.log(`${es ? "→ " : "  "}${k.displayName || "(sin nombre)"} · ${k.name.split("/").pop()} · límites: ${JSON.stringify(k.restrictions || {})}`);
}
if (!objetivo) throw new Error("No encuentro la clave de la app entre las del proyecto");
if (MODO === "limitar") {
  const op = await api(`https://apikeys.googleapis.com/v2/${objetivo.name}?updateMask=restrictions.browserKeyRestrictions`, "PATCH",
    { restrictions: { browserKeyRestrictions: { allowedReferrers: WEBS } } });
  let hecho = op;
  for (let i = 0; i < 20 && !hecho.done; i++) { await new Promise(r => setTimeout(r, 2000)); hecho = await api(`https://apikeys.googleapis.com/v2/${op.name}`); }
  if (hecho.error) throw new Error(JSON.stringify(hecho.error));
  const k = await api(`https://apikeys.googleapis.com/v2/${objetivo.name}`);
  console.log("Límites ahora:", JSON.stringify(k.restrictions));
}
