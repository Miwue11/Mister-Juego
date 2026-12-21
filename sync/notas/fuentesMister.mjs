// Notas por fuente que lee la app de cláusulas en las 4 ligas de prueba de Mister (fuentes/j{n}): son las de Mister, ya en puntos
// con los eventos incluidos, y mandan sobre las de FutbolFantasy, que va por detrás y rellena a los cronistas con SofaScore.
import { sinCalificar } from "./emparejar.mjs";

// Pone en doc (notas/j{n}) las notas de Mister y da por completos los partidos que Mister ya tiene con las cuatro fuentes.
// fu = fuentes/j{n}: { jugadores: { idMister: { as, marca, md, sofascore } }, partidos: [idMisterPartido] }.
// Devuelve cuántos jugadores ha puesto.
export function aplicarFuentes(doc, fu, misterJug) {
  if (!fu?.jugadores) return 0;
  const ev = {};
  for (const m of misterJug) for (const j of m.jugadores) ev[j.id] = j.ev;
  let n = 0;
  for (const [id, v] of Object.entries(fu.jugadores)) {
    if (!(id in ev)) continue;
    doc.jugadores[id] = sinCalificar({ marca: v.marca, as: v.as, md: v.md, sofascore: v.sofascore }, ev[id]);
    n++;
  }
  const cerrados = new Set((fu.partidos || []).map(String));
  for (const p of Object.values(doc.partidos || {})) if (p.mister != null && cerrados.has(String(p.mister))) p.completo = true;
  return n;
}
