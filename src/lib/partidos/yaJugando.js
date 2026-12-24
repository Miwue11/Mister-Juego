// Cuántos de estos jugadores han empezado ya su partido de la jornada (la misma cuenta en Inicio y en Mi equipo).
export const yaJugando = (j, ids) => ids.filter(id => j.puntosEnVivo?.[id]?.empezado).length;
