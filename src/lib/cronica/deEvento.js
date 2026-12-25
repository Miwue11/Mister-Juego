// Crónica de un anuncio de fin de jornada: la que trae el anuncio o, para jornadas cerradas antes de que
// existiera, la de la última jornada que guarda el resumen de la temporada.
const DIA = 24 * 36e5;

export const cronicaDeEvento = (j, e) => e.cronica || (j.temporada?.cronica?.numero === e.numero ? j.temporada.cronica : null);

// Anuncio cuya crónica abre el Tablón: el de la última jornada cerrada, solo durante el día siguiente al cierre.
export function eventoDePortada(j, eventos, ahora = Date.now()) {
  const [e] = eventos.filter(x => x.tipo === "jornada" && x.ranking).sort((a, b) => b.ts - a.ts || b.numero - a.numero);
  return e && ahora - e.ts < DIA && cronicaDeEvento(j, e) ? e : null;
}
