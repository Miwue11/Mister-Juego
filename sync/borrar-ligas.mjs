// Borra ligas enteras (todo lo que cuelga de ligas/{código}), sus invitaciones y su código en la lista
// «Mis ligas» de cada usuario. Se lanza a mano desde Actions («Borrar ligas»). No se puede deshacer.
// En el registro (público) solo salen códigos y recuentos, nunca nombres.
import { initDb } from "./lib/firebase.mjs";
import { borrarLiga } from "./arbitro/borrar.mjs";

// «LISTAR» en vez de códigos: muestra todas las ligas (código, nombre, estado y cuántos jugadores).
if (String(process.argv[2] || "").trim().toUpperCase() === "LISTAR") {
  const db0 = initDb();
  for (const l of (await db0.collection("ligas").get()).docs) {
    const estado = (await db0.doc(`ligas/${l.id}/juego/config`).get()).data()?.estado || "sin empezar";
    console.log(`${l.id} · ${l.data().nombre || "(sin nombre)"} · ${estado} · ${Object.keys(l.data().miembros || {}).length} jugadores`);
  }
  process.exit(0);
}
const codigos = [...new Set(String(process.argv[2] || "").toUpperCase().split(/[\s,]+/).filter(c => /^[A-Z0-9]{6}$/.test(c)))];
if (!codigos.length) { console.error("Indica los códigos separados por comas"); process.exit(1); }

const db = initDb();
for (const c of codigos) {
  const r = await borrarLiga(db, c);
  console.log(r ? `${c}: borrada (${r.invitaciones} invitaciones, quitada de ${r.usuarios} usuarios)` : `${c}: no existe`);
}
process.exit(0);
