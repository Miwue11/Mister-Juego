// Reinicia el mercado de una liga: lo borra junto con las pujas y las ventas pendientes, y el árbitro abre
// uno nuevo en su siguiente pasada (la mitad de los jugadores de las reglas, para 48 h; la otra mitad
// entra en el primer cierre). Se lanza a mano desde Actions. No imprime nombres.
import { initDb } from "./lib/firebase.mjs";

const codigo = String(process.argv[2] || "").toUpperCase();
if (!/^[A-Z0-9]{6}$/.test(codigo)) { console.error("Uso: reiniciar-mercado.mjs CÓDIGO"); process.exit(1); }
const db = initDb();
const ruta = p => `ligas/${codigo}/${p}`;
if (!(await db.doc("ligas/" + codigo).get()).exists) { console.error("No existe esa liga"); process.exit(1); }
// Borra en lotes de 400 los documentos de una colección.
async function vaciar(col) {
  const docs = (await db.collection(ruta(col)).get()).docs;
  for (let i = 0; i < docs.length; i += 400) { const b = db.batch(); docs.slice(i, i + 400).forEach(d => b.delete(d.ref)); await b.commit(); }
  return docs.length;
}
const antes = ((await db.doc(ruta("juego/mercado")).get()).data()?.items || []).length;
const pujas = await vaciar("juegoPujas");
const ventas = await vaciar("juegoVentas");
await db.doc(ruta("juego/mercado")).delete();
console.log(`Mercado reiniciado: quitados ${antes} jugadores, ${pujas} pujas y ${ventas} ventas. El árbitro abre el nuevo en su siguiente pasada.`);
process.exit(0);
