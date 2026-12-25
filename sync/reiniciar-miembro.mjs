// Reinicia a un miembro de una liga como si acabara de entrar: sus jugadores quedan libres y se borran
// su equipo, saldo, pujas, ofertas, ventas, cesiones y movimientos. Sigue en la liga, así que al abrir
// la app vuelve a elegir entre rellenar el equipo o empezar desde cero. Se lanza a mano desde Actions.
// Para no publicar nombres en el registro, el miembro se indica con el principio del SHA-256 de su nombre.
import { createHash } from "node:crypto";
import { FieldValue } from "firebase-admin/firestore";
import { initDb } from "./lib/firebase.mjs";

const [codigo, huella] = [String(process.argv[2] || "").toUpperCase(), String(process.argv[3] || "").toLowerCase()];
if (!/^[A-Z0-9]{6}$/.test(codigo) || huella.length < 8) { console.error("Uso: reiniciar-miembro.mjs CÓDIGO HUELLA"); process.exit(1); }
const db = initDb();
const liga = (await db.doc("ligas/" + codigo).get()).data();
const hash = n => createHash("sha256").update(n).digest("hex");
const nombres = Object.keys(liga?.miembros || {}).filter(n => hash(n).startsWith(huella));
if (nombres.length !== 1) { console.error(`Miembros que encajan: ${nombres.length} (tiene que ser 1)`); process.exit(1); }
const n = nombres[0];
const ruta = p => `ligas/${codigo}/${p}`;
const borrar = async docs => { for (let i = 0; i < docs.length; i += 400) { const b = db.batch(); docs.slice(i, i + 400).forEach(d => b.delete(d.ref)); await b.commit(); } return docs.length; };
const q = (col, campo) => db.collection(ruta(col)).where(campo, "==", n).get().then(r => r.docs);

// Los que tenía cedidos de otro vuelven a su dueño; los suyos quedan libres.
const cedidos = await q("juegoFichajes", "cesion.a");
for (const d of cedidos) if (d.data().dueno !== n) await d.ref.update({ cesion: FieldValue.delete() });
const jugadores = await borrar(await q("juegoFichajes", "dueno"));
// Sus ventas salen del mercado (sin dueño ya no tienen sentido).
const mref = db.doc(ruta("juego/mercado"));
const m = (await mref.get()).data();
if (m?.items) await mref.update({ items: m.items.filter(i => i.vendedor !== n) });
const resto = await borrar([
  ...await q("juegoPujas", "member"), ...await q("juegoVentas", "vendedor"), ...await q("juegoOfertas", "de"), ...await q("juegoOfertas", "a"),
  ...await q("juegoCesiones", "de"), ...await q("juegoCesiones", "a"), ...await q("juegoMovs", "member")
]);
await db.doc(ruta("juegoEquipos/" + n)).delete();
await db.doc(ruta("juegoBorradores/" + n)).delete();
await db.doc(ruta("juegoSaldos/" + n)).delete();
console.log(`Reiniciado: ${jugadores} jugadores libres, ${resto} documentos borrados. Al abrir la app elegirá cómo empezar.`);
process.exit(0);
