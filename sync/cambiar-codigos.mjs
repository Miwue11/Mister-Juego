// Cambia el código de las ligas (workflow «Cambiar códigos de liga»). El código nuevo no sale en el registro: se ve en la app.
// Uso: node cambiar-codigos.mjs contar|cambiar [CÓDIGO]. Sin código, todas las ligas. «contar» solo lee y no cambia nada.
import { initDb } from "./lib/firebase.mjs";
import { aliasLiga, taparNombres } from "./lib/registro.mjs";
import { leerLiga, trasladarLiga } from "./lib/traslado.mjs";

const [modo, crudo] = process.argv.slice(2);
const solo = String(crudo || "").trim().toUpperCase();
if (!["contar", "cambiar"].includes(modo) || (solo && !/^[A-Z0-9]{6}$/.test(solo))) { console.error("Uso: cambiar-codigos.mjs contar|cambiar [CÓDIGO]"); process.exit(1); }

const db = initDb();
const todas = (await db.collection("ligas").get()).docs;
todas.forEach(l => { aliasLiga(l.id); taparNombres(l.data().nombre, ...Object.keys(l.data().miembros || {})); });
const ligas = todas.filter(l => !solo || l.id === solo);
if (!ligas.length) { console.error("No existe esa liga"); process.exit(1); }

let fallos = 0, total = 0;
for (const l of ligas) {
  const quien = `${aliasLiga(l.id)} (${Object.keys(l.data().miembros || {}).length} miembros)`;
  try {
    if (modo === "contar") {
      const cuantos = Object.keys(await leerLiga(l.ref)).length;
      total += cuantos;
      console.log(`${quien}: ${cuantos} documentos`);
      continue;
    }
    const t0 = Date.now();
    const r = await trasladarLiga(db, l.id);
    aliasLiga(r.nuevo);
    total += r.documentos;
    console.log(`${quien}: código cambiado · ${r.documentos} documentos · ${r.moviles} móviles · ${Math.round((Date.now() - t0) / 1000)} s`);
  } catch (e) {
    fallos++;
    console.error(`${quien}: sin cambiar, sigue como estaba (${e.message})`);
    if (modo === "cambiar") break;   // ante un fallo no se sigue con las demás
  }
}
console.log(`${modo === "contar" ? "Recuento" : "Cambio"}: ${ligas.length} ligas, ${total} documentos, ${fallos} fallos`);
process.exit(fallos ? 1 : 0);
