// Borra ligas enteras (todo lo que cuelga de ligas/{código}), sus invitaciones y su código en la lista
// «Mis ligas» de cada usuario. Se lanza a mano desde Actions («Borrar ligas»). No se puede deshacer.
// En el registro (público) solo salen recuentos, nunca códigos ni nombres.
import { initDb } from "./lib/firebase.mjs";
import { borrarLiga } from "./arbitro/borrar.mjs";
import { aliasLiga } from "./lib/registro.mjs";

// «LISTAR» en vez de códigos: cuenta las ligas (estado y cuántos jugadores; el código se ve en la app).
if (String(process.argv[2] || "").trim().toUpperCase() === "LISTAR") {
  const db0 = initDb();
  for (const l of (await db0.collection("ligas").get()).docs) {
    const estado = (await db0.doc(`ligas/${l.id}/juego/config`).get()).data()?.estado || "sin empezar";
    console.log(`${aliasLiga(l.id)} · ${estado} · ${Object.keys(l.data().miembros || {}).length} jugadores`);
  }
  process.exit(0);
}
const codigos = [...new Set(String(process.argv[2] || "").toUpperCase().split(/[\s,]+/).filter(c => /^[A-Z0-9]{6}$/.test(c)))];
if (!codigos.length) { console.error("Indica los códigos separados por comas"); process.exit(1); }

const db = initDb();
for (const c of codigos) {
  const r = await borrarLiga(db, c);
  console.log(r ? `${aliasLiga(c)}: borrada (${r.invitaciones} invitaciones, quitada de ${r.usuarios} usuarios)` : `${aliasLiga(c)}: no existe`);
}
process.exit(0);
