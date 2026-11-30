// Prueba: lee las notas de una jornada y las guarda en notas/j{n} (documento común, no toca ninguna liga).
import { initDb } from "../lib/firebase.mjs";
import { actualizarNotas } from "../notas.mjs";
const n = +process.argv[2];
const db = initDb();
console.log("Partidos leídos:", await actualizarNotas(db, [n]));
const d = (await db.doc("notas/j" + n).get()).data();
console.log("Jugadores con notas:", Object.keys(d?.jugadores || {}).length, "· completa:", d?.completa);
const mj = (await db.doc("jornadas/" + n).get()).data();
const nombres = Object.fromEntries(mj.partidos.flatMap(p => Object.values(p.jugadores || {}).flat()).map(j => [String(j.id), `${j.nombre} (Mister ${j.pts})`]));
Object.entries(d.jugadores).slice(0, 15).forEach(([id, v]) => console.log(" ", nombres[id] || id, JSON.stringify(v)));
const jugaron = mj.partidos.flatMap(p => Object.values(p.jugadores || {}).flat()).filter(j => j.jugado);
const sin = jugaron.filter(j => !d.jugadores[String(j.id)]);
console.log(`Jugaron ${jugaron.length}; sin notas ${sin.length}:`, sin.slice(0, 25).map(j => j.nombre).join(", "));
process.exit(0);
