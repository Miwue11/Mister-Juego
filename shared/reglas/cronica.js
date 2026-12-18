// Crónica de una jornada cerrada: el ganador, el fichaje de la semana (más puntos por millón pagado),
// el banquillazo (más puntos que se quedaron en el banquillo), el capitán que falló y quién sube o baja
// en la general. Función pura: la calcula el árbitro al cerrar la jornada y la enseña la app.

const M = 1e6;

// Puntos de un jugador en la jornada (0 si no jugó).
const ptsDe = (pts, id) => (pts[id]?.jugado ? +pts[id].pts || 0 : 0);

// Ganador: el primero de los premios.
function ganadorDe(premios) {
  const [m, p] = Object.entries(premios).sort((a, b) => a[1].puesto - b[1].puesto)[0] || [];
  return m ? { m, pts: p.pts, premio: p.total } : null;
}

// El titular que más puntos dio por cada millón que costó (sin contar el doble del capitán).
function fichajeDe(detalle, fichajes) {
  let mejor = null;
  for (const [m, det] of Object.entries(detalle)) for (const d of det || []) {
    const f = fichajes[d.quien], pts = d.cap ? d.pts / 2 : d.pts;
    if (!f || f.dueno !== m || !(f.compra > 0) || pts <= 0) continue;
    const porM = pts / (f.compra / M);
    if (!mejor || porM > mejor.porM) mejor = { id: String(d.quien), m, pts, precio: f.compra, porM: Math.round(porM * 10) / 10 };
  }
  return mejor;
}

// Quién dejó más puntos en el banquillo (suplentes que puntuaron y no entraron).
function banquillazoDe(detalle, alineaciones, pts) {
  let peor = null;
  for (const [m, al] of Object.entries(alineaciones)) {
    const usados = new Set((detalle[m] || []).map(d => String(d.quien)));
    const perdidos = (al?.banquillo || []).filter(id => !usados.has(String(id))).reduce((a, id) => a + Math.max(0, ptsDe(pts, id)), 0);
    if (perdidos > 0 && (!peor || perdidos > peor.pts)) peor = { m, pts: perdidos };
  }
  return peor;
}

// El capitán con menos puntos, si se quedó en 2 o menos.
function capitanDe(alineaciones, pts) {
  let peor = null;
  for (const [m, al] of Object.entries(alineaciones)) {
    if (!al?.capitan || al.cero) continue;
    const p = ptsDe(pts, al.capitan);
    if (p <= 2 && (!peor || p < peor.pts)) peor = { m, id: String(al.capitan), pts: p };
  }
  return peor;
}

// Puesto de cada miembro en la general según sus totales (empates por nombre, para que sea estable).
const puestos = totales => Object.fromEntries(Object.keys(totales).sort((a, b) => totales[b] - totales[a] || a.localeCompare(b)).map((m, i) => [m, i + 1]));

// El que más sube y el que más baja en la general con esta jornada.
function movimientosDe(totalesAntes, puntos) {
  const antes = puestos(totalesAntes);
  const despues = puestos(Object.fromEntries(Object.keys(totalesAntes).map(m => [m, (totalesAntes[m] || 0) + (puntos[m] || 0)])));
  let sube = null, baja = null;
  for (const m of Object.keys(antes)) {
    const d = antes[m] - despues[m];
    if (d > 0 && (!sube || d > sube.de - sube.a)) sube = { m, de: antes[m], a: despues[m] };
    if (d < 0 && (!baja || -d > baja.a - baja.de)) baja = { m, de: antes[m], a: despues[m] };
  }
  return { sube, baja };
}

// Crónica completa. alineaciones: las fijadas de la jornada; pts: puntos de cada jugador; totalesAntes: general antes.
export function cronicaJornada({ numero, premios = {}, puntos = {}, detalle = {}, alineaciones = {}, pts = {}, fichajes = {}, totalesAntes = {} }) {
  return {
    numero,
    ganador: ganadorDe(premios),
    fichaje: fichajeDe(detalle, fichajes),
    banquillazo: banquillazoDe(detalle, alineaciones, pts),
    capitan: capitanDe(alineaciones, pts),
    ...movimientosDe(totalesAntes, puntos)
  };
}
