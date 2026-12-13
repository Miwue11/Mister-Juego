// Eventos (goles, tarjetas, cambios) de un jugador: en una lista de partidos y en los de la jornada vista.
export function eventosEnPartidos(partidos, id) {
  for (const m of partidos || [])
    for (const lista of Object.values(m.jugadores || {}))
      for (const p of lista || []) if (String(p.id) === String(id)) return p.eventos || [];
  return [];
}

export const eventosDe = (j, id) => eventosEnPartidos(j.actual?.partidos, id);
