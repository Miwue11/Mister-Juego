// Pone en notas/j{n} los puntos del MPR (experimental) como una fuente más («mpr»), solo para las ligas que lo elijan en su fórmula.
// mpr = mpr/c{n}: { jugadores: { idMister: { pts: { total } } } }. Los puntos son enteros (nota → puntos + eventos + asistencias + castigos),
// como el resto de fuentes de notas/. Un jugador sin puntos MPR no recibe la fuente y esas ligas usan el respaldo de siempre.
export function aplicarMpr(doc, mpr) {
  if (!mpr?.jugadores) return 0;
  let n = 0;
  for (const [id, r] of Object.entries(mpr.jugadores)) {
    const total = r?.pts?.total;
    if (!Number.isFinite(total)) continue;
    doc.jugadores[id] = { ...(doc.jugadores[id] || {}), mpr: total };
    n++;
  }
  return n;
}
