// Diagnóstico de solo lectura del mercado de una liga: cuántos jugadores hay de cada tipo (sin nombres).
import { initDb } from "./lib/firebase.mjs";
const codigo = String(process.argv[2] || "").toUpperCase();
const db = initDb();
const m = (await db.doc(`ligas/${codigo}/juego/mercado`).get()).data() || {};
const items = m.items || [];
const ahora = Date.now(), h = t => (t ? Math.round((t - ahora) / 36e5) + " h" : String(t));
const grupos = {};
for (const i of items) {
  const k = `${i.vendedor ? "de un miembro" : "de la liga"} · hasta ${i.hasta == null ? "sin fecha" : i.hasta < ahora ? "ya pasado" : h(i.hasta)} · desde ${i.desde ? Math.round((ahora - i.desde) / 36e5) + " h" : "?"}`;
  grupos[k] = (grupos[k] || 0) + 1;
}
console.log(`Mercado: ${items.length} jugadores · cierre en ${h(m.cierre)} · pretemporada ${!!m.pretemporada} · versión ${m.version}`);
for (const [k, n] of Object.entries(grupos).sort((a, b) => b[1] - a[1])) console.log(`${n} × ${k}`);
const cfg = (await db.doc(`ligas/${codigo}/juego/config`).get()).data() || {};
console.log(`tamMercado ${cfg.tamMercado} · desdeJornada ${cfg.desdeJornada} · mercadoV ${cfg.mercadoV}`);
const ventas = await db.collection(`ligas/${codigo}/juegoVentas`).get();
console.log(`juegoVentas: ${ventas.size}`);
process.exit(0);
