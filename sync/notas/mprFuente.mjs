// Pone en notas/j{n} los puntos del MPR (experimental) como una fuente más («mpr»), solo para las ligas que lo elijan en su fórmula.
// mpr = mpr/c{n}: { jugadores: { idMister: { pts: { total } } } }. Los puntos son enteros (nota → puntos + eventos + asistencias + castigos),
// como el resto de fuentes de notas/. Un jugador sin puntos MPR no recibe la fuente y las ligas solo de MPR le ponen el Mixto de Mister (RESERVA_MPR).
// Los eventos (gol, roja…) se ponen con los que Mister tiene ahora (misterJug), no con los de la última pasada del MPR, que va cada 20 min.
export function aplicarMpr(doc, mpr, misterJug = []) {
  if (!mpr?.jugadores) return 0;
  const ev = {};
  for (const m of misterJug) for (const j of m.jugadores) ev[j.id] = j.ev;
  let n = 0;
  for (const [id, r] of Object.entries(mpr.jugadores)) {
    let total = r?.pts?.total;
    if (!Number.isFinite(total)) continue;
    if (id in ev && Number.isFinite(r.pts.eventos)) total += ev[id] - r.pts.eventos;
    doc.jugadores[id] = { ...(doc.jugadores[id] || {}), mpr: total };
    n++;
  }
  return n;
}
