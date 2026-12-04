// Once ideal de una jornada con los puntos de la liga: para cada formación permitida, el mejor portero y
// los mejores de cada puesto que hayan jugado; se queda la formación que más suma. Con la jornada en
// juego cambia con cada actualización de puntos.
import { FORMACIONES } from "./liga.js";
import { parseFormacion } from "./alineacion.js";

// Los n mejores de un puesto (más puntos primero) entre los que han jugado.
function mejores(lista, pos, n) {
  return lista.filter(p => p.pos === pos).sort((a, b) => b.pts - a.pts).slice(0, n);
}

// Once de una formación concreta (null si no hay bastantes jugadores de algún puesto).
function onceDe(lista, formacion) {
  const need = parseFormacion(formacion);
  const once = [1, 2, 3, 4].flatMap(pos => mejores(lista, pos, need[pos]));
  return once.length === 11 ? { formacion, jugadores: once, total: once.reduce((a, p) => a + p.pts, 0) } : null;
}

// puntos: { id: { pts, pos, jugado } } (como puntosEnVivo). Devuelve { formacion, jugadores: [{ id, pts, pos }], total } o null.
export function onceIdeal(puntos = {}) {
  const lista = Object.entries(puntos).filter(([, v]) => v.jugado && v.pos).map(([id, v]) => ({ id, pts: +v.pts || 0, pos: +v.pos }));
  return FORMACIONES.map(f => onceDe(lista, f)).filter(Boolean).sort((a, b) => b.total - a.total)[0] || null;
}
