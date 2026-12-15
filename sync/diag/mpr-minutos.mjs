// Temporal y de solo lectura: puntos de la nota MPR frente al Mixto 2 de Mister según los minutos jugados (J16). No escribe nada.
import { initDb } from "../lib/firebase.mjs";
const db = initDb(), N = 16;
const [mpr, notas] = (await Promise.all([db.doc("mpr/c" + N).get(), db.doc("notas/j" + N).get()])).map(d => d.data());
const media = a => a.reduce((x, y) => x + y, 0) / (a.length || 1);
const filas = [];
for (const [id, r] of Object.entries(mpr.jugadores)) {
  const n = notas.jugadores[id]; if (r.nota == null || !n || ![n.as, n.marca, n.sofascore].every(Number.isFinite)) continue;
  filas.push({ min: r.minutos, nPts: r.pts?.nota, ev: r.pts?.eventos ?? 0, ref: (n.as + n.marca) / 4 + n.sofascore / 2, nota: r.nota });
}
for (const [a, b] of [[1, 15], [15, 30], [30, 45], [45, 60], [60, 75], [75, 100], [100, 130]]) {
  const g = filas.filter(f => f.min >= a && f.min < b); if (!g.length) continue;
  console.log("MIN:", a + "-" + b, "n", g.length, "nota media", media(g.map(f => f.nota)).toFixed(2), "pts nota", media(g.map(f => f.nPts)).toFixed(2), "Mixto 2 sin eventos", media(g.map(f => f.ref - f.ev)).toFixed(2));
}
const cortos = filas.filter(f => f.min < 30).sort((x, y) => x.min - y.min).slice(0, 25);
for (const f of cortos) console.log("CORTO:", f.min, "nota", f.nota, "pts nota", f.nPts, "Mixto2 sin ev", (f.ref - f.ev).toFixed(1));
