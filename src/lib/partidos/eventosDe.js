// Eventos (goles, tarjetas, cambios) de un jugador en los partidos de la jornada vista.
export function eventosDe(j, id) {
  for (const m of j.actual?.partidos || [])
    for (const lista of Object.values(m.jugadores || {}))
      for (const p of lista || []) if (String(p.id) === String(id)) return p.eventos || [];
  return [];
}
