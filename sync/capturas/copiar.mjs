// Capturas, paso 1: copia de Firestore (solo lectura) los datos comunes y una liga de prueba a un
// JSON, con los nombres de los jugadores de la liga cambiados por otros inventados. Se usa en un
// emulador local para hacer capturas de la app sin tocar los datos reales.
import { writeFileSync } from "node:fs";
import admin from "firebase-admin";
import { protegerRegistro } from "../lib/registro.mjs";

protegerRegistro();
const LIGA = String(process.env.LIGA_PRUEBA || "").toUpperCase();
if (!/^[A-Z0-9]{6}$/.test(LIGA)) throw new Error("Falta el código de la liga de prueba");
const LIGA_FALSA = "PRUEBA"; // el código real no llega a las capturas, que se pueden descargar (la usa también fotos.mjs)
const SALTAR = new Set(["claves", "intentos"]); // huellas de PIN: no se copian
admin.initializeApp({ credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
const db = admin.firestore();

const docs = {};
const guarda = d => { if (d.exists) docs[d.ref.path] = d.data(); };
for (const p of ["pool/actual", "fotos/actual", "jornada/actual", "jornada/laliga", "jornada/calendario"]) guarda(await db.doc(p).get());
const n = docs["jornada/actual"]?.numero || 1;
for (const j of [n - 2, n - 1, n]) if (j > 0) { guarda(await db.doc("jornadas/" + j).get()); guarda(await db.doc("notas/j" + j).get()); }

// La liga entera, colección a colección (un nivel: así es como guarda la app sus datos).
const liga = db.doc("ligas/" + LIGA);
guarda(await liga.get());
for (const c of await liga.listCollections()) {
  if (SALTAR.has(c.id)) continue;
  for (const d of (await c.get()).docs) guarda(d);
}

// Nombres inventados para los miembros (en claves, valores y textos).
const reales = Object.keys(docs["ligas/" + LIGA]?.miembros || {});
const falsos = ["Ana", "Beto", "Ceci", "Dani", "Eva", "Fede", "Gema", "Hugo", "Inés", "Juan"];
let texto = JSON.stringify(docs);
reales.forEach((r, i) => {
  const esc = r.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  texto = texto.replace(new RegExp(`(?<![\\p{L}\\d])${esc}(?![\\p{L}\\d])`, "gu"), falsos[i] || `Jugador${i}`);
});
texto = texto.replaceAll(LIGA, LIGA_FALSA);
writeFileSync(process.argv[2] || "datos.json", texto);
console.log(`Copiados ${Object.keys(docs).length} documentos (${reales.length} miembros renombrados)`);
process.exit(0);
