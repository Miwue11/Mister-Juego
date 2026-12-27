// Apunta en un archivo los jugadores que tienen foto, para que generar.py les dibuje la cara. Solo lee.
import fs from "node:fs";
import { initDb } from "../lib/firebase.mjs";

const db = initDb();
const [pool, fotos] = await Promise.all(["pool/actual", "fotos/actual"].map(async ruta => (await db.doc(ruta).get()).data()));
const url = fotos?.jugadores || {};
// la misma foto de reserva que usa la app (components/jugador/Foto.jsx)
const CDN = "https://cdn-mister.mundodeportivo.com/";
const mister = j => (String(j.f || "").startsWith(CDN) ? j.f : `${CDN}file/cdn-common/players/${encodeURIComponent(j.id)}.png`);
const lista = (pool?.jugadores || []).map(j => ({ id: String(j.id), url: url[j.id] || null, mister: mister(j), eq: j.eq, pos: j.pos }));
fs.writeFileSync(process.argv[2], JSON.stringify(lista));
console.log("Jugadores con foto:", lista.length);
process.exit(0);
