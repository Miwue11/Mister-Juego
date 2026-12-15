// Temporal y de solo lectura: compara el MPR de la J16 con las notas de las otras fuentes y revisa los minutos de un jugador. No escribe nada.
import { initDb } from "../lib/firebase.mjs";
import { partidosDelDia, resumenDePartido } from "../mpr/integracion/espn.mjs";

const db = initDb(), N = 16;
const [mpr, notas, mj] = (await Promise.all([db.doc("mpr/c" + N).get(), db.doc("notas/j" + N).get(), db.doc("jornadas/" + N).get()])).map(d => d.data());
const jug = {};
for (const m of mj.partidos) for (const j of Object.values(m.jugadores || {}).flat()) jug[String(j.id)] = { n: j.nombre, pos: j.pos, ev: j.eventos || [] };
const rodri = Object.entries(jug).filter(([, j]) => /rodri hern/i.test(j.n || ""));
for (const [id, j] of rodri) console.log("RODRI:" + JSON.stringify({ id, j, mpr: mpr.jugadores[id], notas: notas.jugadores[id] }));
// Calibración: nota MPR contra la media de las fuentes de Mister (puntos con eventos incluidos), solo jugadores con 60 min o más.
const filas = [];
for (const [id, r] of Object.entries(mpr.jugadores)) {
  const n = notas.jugadores[id]; if (r.nota == null || r.minutos < 60 || !n) continue;
  const v = ["marca", "as", "sofascore"].map(k => n[k]).filter(x => Number.isFinite(x));
  if (v.length < 3) continue;
  const ref = (n.as + n.marca) / 4 + n.sofascore / 2;   // Mixto 2
  filas.push({ id, pos: jug[id]?.pos, nota: r.nota, mpr: r.pts?.total, ref, sofa: n.sofascore, eventos: r.pts?.eventos ?? 0, perfil: r.perfil });
}
const media = a => a.reduce((x, y) => x + y, 0) / (a.length || 1);
console.log("CAL:n", filas.length, "media nota", media(filas.map(f => f.nota)).toFixed(2), "media pts MPR", media(filas.map(f => f.mpr)).toFixed(2), "media Mixto 2", media(filas.map(f => f.ref)).toFixed(2), "media SofaScore pts", media(filas.map(f => f.sofa)).toFixed(2));
// Sin eventos (solo la parte de nota): MPR pts de nota vs Mixto 2 menos sus eventos.
const base = filas.map(f => ({ ...f, refBase: f.ref - f.eventos }));
const X = base.map(f => f.nota), Y = base.map(f => f.refBase), mx = media(X), my = media(Y);
const b = X.reduce((a, x, i) => a + (x - mx) * (Y[i] - my), 0) / X.reduce((a, x) => a + (x - mx) ** 2, 0);
const corr = X.reduce((a, x, i) => a + (x - mx) * (Y[i] - my), 0) / Math.sqrt(X.reduce((a, x) => a + (x - mx) ** 2, 0) * Y.reduce((a, y) => a + (y - my) ** 2, 0));
console.log("CAL:regresion refBase = ", (my - b * mx).toFixed(2), "+", b.toFixed(2), "· nota; correlación", corr.toFixed(2));
for (const lo of [3, 4, 5, 5.5, 6, 6.5, 7, 7.5, 8, 9]) { const g = base.filter(f => f.nota >= lo && f.nota < lo + (lo < 5 ? 1 : 0.5)); if (g.length) console.log("CAL:bin", lo, "n", g.length, "pts nota actuales", media(g.map(f => Math.max(-4, Math.min(12, Math.round(5 * (f.nota - 6)))))).toFixed(1), "Mixto 2 sin eventos", media(g.map(f => f.refBase)).toFixed(1)); }
for (const p of [1, 2, 3, 4]) { const g = base.filter(f => f.pos == p); if (g.length) console.log("CAL:pos", p, "n", g.length, "nota", media(g.map(f => f.nota)).toFixed(2), "Mixto 2 sin eventos", media(g.map(f => f.refBase)).toFixed(2)); }
// Minutos de Rodri en ESPN.
for (const d of ["20261211", "20261212", "20261213", "20261214"]) for (const e of await partidosDelDia(d)) {
  const s = await resumenDePartido(e.id);
  for (const r of s.rosters) for (const p of r.roster) if (/^Rodri$/i.test(p.athlete.displayName)) {
    console.log("ESPN:", e.id, r.team.displayName, JSON.stringify({ pos: p.position?.abbreviation, starter: p.starter, subbedIn: p.subbedIn, subbedOut: p.subbedOut, stats: Object.fromEntries((p.stats || []).map(x => [x.name, x.value])) }));
    for (const c of s.commentary || []) if (/Rodri\b/.test(c.text || "") && /(replaces|card|injur|Delay)/i.test(c.text)) console.log("ESPN-JUGADA:", c.time?.displayValue, c.text);
  }
}
