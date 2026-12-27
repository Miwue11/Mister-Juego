// Apunta en un archivo los jugadores que tienen foto, para que generar.py les dibuje la cara. Solo lee.
import fs from "node:fs";
import { initDb } from "../lib/firebase.mjs";

const db = initDb();
const [pool, fotos] = await Promise.all(["pool/actual", "fotos/actual"].map(async ruta => (await db.doc(ruta).get()).data()));
const url = fotos?.jugadores || {};
const lista = (pool?.jugadores || []).filter(j => url[j.id]).map(j => ({ id: String(j.id), url: url[j.id], eq: j.eq, pos: j.pos }));
fs.writeFileSync(process.argv[2], JSON.stringify(lista));
console.log("Jugadores con foto:", lista.length);
process.exit(0);
