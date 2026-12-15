// Temporal y de solo lectura: jugadores de la J16 con roja, doble amarilla, propia o penalti fallado/cometido, con su MPR frente a las otras notas.
import { initDb } from "../lib/firebase.mjs";
import { partidosDelDia, resumenDePartido } from "../mpr/integracion/espn.mjs";

const db = initDb(), N = 16;
const [mpr, notas, mj] = (await Promise.all([db.doc("mpr/c" + N).get(), db.doc("notas/j" + N).get(), db.doc("jornadas/" + N).get()])).map(d => d.data());
const jug = {};
for (const m of mj.partidos) for (const j of Object.values(m.jugadores || {}).flat()) jug[String(j.id)] = { n: j.nombre, pos: j.pos, ev: (j.eventos || []).map(e => e.c) };
const fila = (id, motivo) => { const n = notas.jugadores[id] || {}, r = mpr.jugadores[id] || {}; console.log("CAS:" + JSON.stringify({ j: jug[id]?.n, pos: jug[id]?.pos, motivo, min: r.minutos, nota: r.nota, ptsMpr: r.pts?.total, nPts: r.pts?.nota, ev: r.pts?.eventos, D: r.dim?.D?.s, A: r.dim?.A?.s, marca: n.marca, as: n.as, md: n.md, sofa: n.sofascore, mixto2: n.as != null ? Math.round((n.as + n.marca) / 4 + n.sofascore / 2) : null })); };
for (const [id, j] of Object.entries(jug)) {
  const r = mpr.jugadores[id];
  if (j.ev.includes("red")) fila(id, "roja");
  else if (j.ev.some(c => c === "second_yellow" || c === "double")) fila(id, "doble amarilla");
  if (r?.dim?.A?.c?.propias) fila(id, "propia");
  if (r?.dim?.A?.c?.penaltisFallados) fila(id, "penalti fallado");
}
// Penaltis cometidos (texto de ESPN) y goles en propia con su equipo, para ver cómo vienen en los datos.
for (const d of ["20261211", "20261212", "20261213", "20261214"]) for (const e of await partidosDelDia(d)) {
  const s = await resumenDePartido(e.id);
  for (const c of s.commentary || []) {
    const t = c.play?.type?.type || "";
    if (/Penalty conceded/i.test(c.text || "") || t === "own-goal") console.log("ESPN:", e.id, t, c.time?.displayValue, "equipo:", c.play?.team?.displayName, "|", c.text, "|", JSON.stringify((c.play?.participants || []).map(p => p.athlete?.displayName)));
  }
}
