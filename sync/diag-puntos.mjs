// TEMPORAL (solo lectura): recuento de códigos de eventos guardados en jornadas/{n}, sin nombres.
import { initDb } from "./lib/firebase.mjs";
const db = initDb();
const cuenta = {}, claves = new Set(), porteros = {};
for (let n = 1; n <= 38; n++) {
  const d = (await db.doc("jornadas/" + n).get()).data();
  for (const m of d?.partidos || [])
    for (const p of Object.values(m.jugadores || {}).flat())
      for (const e of p.eventos || []) {
        cuenta[e.c] = (cuenta[e.c] || 0) + 1;
        Object.keys(e).forEach(k => claves.add(k));
        if (p.pos === 1) porteros[e.c] = (porteros[e.c] || 0) + 1;
      }
}
console.log("EVENTOS " + JSON.stringify(cuenta));
console.log("PORTEROS " + JSON.stringify(porteros));
console.log("CLAVES " + JSON.stringify([...claves]));
process.exit(0);
