// Once de cada miembro antes de que el árbitro lo fije: la alineación que tiene guardada ahora mismo,
// puntuada con los puntos en vivo. Sirve para «Mi liga» de un partido mientras la jornada no está fijada.
import { estadoEquipos, puntuar } from "../../../shared/reglas.js";

// ¿Sigue abierta la jornada? (algún partido sin terminar). Las ya jugadas sin once fijado no se inventan.
const jornadaAbierta = partidos => partidos.some(m => m.estado !== "played");

// Alineación guardada de un miembro con el equipo y el puesto de cada jugador, como la fija el árbitro.
function alineacionGuardada(e, porId) {
  const al = e?.alineacion;
  if (!al?.titulares?.length) return null;
  const ids = [...al.titulares, ...(al.banquillo || [])];
  return {
    ...al,
    equipos: Object.fromEntries(ids.map(id => [id, porId[id]?.eq ?? 0])),
    posiciones: Object.fromEntries(ids.map(id => [id, porId[id]?.pos ?? 0]))
  };
}

// { miembro: { total, detalle, al } } con el once guardado de cada uno; null si la jornada ya acabó.
export function puntosOnceActual(j) {
  const partidos = j.actual?.partidos || [];
  if (!partidos.length || !jornadaAbierta(partidos)) return null;
  const opciones = { capitan: j.config.capitan, suplentes: j.config.suplentes, estados: estadoEquipos(partidos) };
  const out = {};
  for (const [m, e] of Object.entries(j.equipos || {})) {
    const al = alineacionGuardada(e, j.porId);
    if (al) out[m] = { ...puntuar(al, j.puntosEnVivo || {}, opciones), al };
  }
  return Object.keys(out).length ? out : null;
}
