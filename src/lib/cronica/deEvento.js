// Crónica de un anuncio de fin de jornada: la que trae el anuncio o, para jornadas cerradas antes de que
// existiera, la de la última jornada que guarda el resumen de la temporada.
export const cronicaDeEvento = (j, e) => e.cronica || (j.temporada?.cronica?.numero === e.numero ? j.temporada.cronica : null);
