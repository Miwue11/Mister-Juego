// Diagnóstico de solo lectura de una jornada pasada en todas las ligas: node diag/jornada.mjs <número>.
// Dice si los puntos, puestos, premios, pagos y la general cuadran (ver revisarJornada.mjs). No escribe nada.
import { initDb } from "../lib/firebase.mjs";
import { aliasLiga, taparNombres } from "../lib/registro.mjs";
import { vistaLiga } from "../arbitro/base.mjs";
import { puntosJornada } from "../arbitro/jornada/puntos.mjs";
import { conDiferencias, revisarJornada } from "./revisarJornada.mjs";

const datosDe = q => q.docs.map(d => d.data());

// Lee lo que hace falta de una liga y devuelve su línea para el registro.
async function revisarLiga(db, n) {
  const config = (await db.doc("juego/config").get()).data();
  const jornadas = datosDe(await db.collection("juegoJornadas").get());
  const jj = jornadas.find(j => j.numero === n);
  if (!config || !jj) return "no tiene esa jornada";
  if (!jj.cerrada) return "sin cerrar";
  const [datos, pagos, equipos] = await Promise.all([puntosJornada(db, { config }, n),
    db.collection("juegoMovs").where("tipo", "==", "premio").get(), db.collection("juegoEquipos").get()]);
  if (!datos) return "sin partidos guardados";
  const r = revisarJornada({ config, jj, datos, pagos: datosDe(pagos), cerradas: jornadas.filter(j => j.cerrada), equipos: Object.fromEntries(equipos.docs.map(d => [d.id, d.data()])) });
  return `${conDiferencias(r) ? "HAY DIFERENCIAS" : "todo cuadra"} ${JSON.stringify(r)}`;
}

const n = Number(process.argv[2]);
if (!Number.isInteger(n) || n < 1 || n > 38) { console.error("Jornada no válida"); process.exit(1); }
const raiz = initDb();
console.log(`Jornada ${n}`);
for (const l of (await raiz.collection("ligas").get()).docs) {
  const alias = aliasLiga(l.id);
  taparNombres(l.data().nombre, ...Object.keys(l.data().miembros || {}));
  try { console.log(`${alias}: ${await revisarLiga(vistaLiga(raiz, l.id), n)}`); } catch (e) { console.log(`${alias}: error ${e.message}`); process.exitCode = 1; }
}
process.exit(process.exitCode ?? 0);
