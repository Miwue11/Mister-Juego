// Tarjetas de un jugador y apercibimiento por acumulación de amarillas (ciclo de 5 de LaLiga), con los eventos de cada jornada.
// Una doble amarilla es expulsión de un partido y sus amarillas no suman al ciclo.
export const CICLO_AMARILLAS = 5;

const cuenta = (ev, cs) => (ev || []).filter(e => cs.includes(e.c)).length;

// Amarillas que suman al ciclo en un partido (ninguna si acabó expulsado por doble amarilla).
export const amarillasDelPartido = ev => (cuenta(ev, ["second_yellow", "double"]) ? 0 : cuenta(ev, ["yellow"]));

// Estado del ciclo con los eventos de cada jornada ({ n: eventos[] }): amarillas acumuladas, las del ciclo en curso,
// si está apercibido (a una de sanción) o sancionado (su última amarilla cerró el ciclo: se pierde el próximo partido).
export function cicloAmarillas(porJornada = {}) {
  const ns = Object.keys(porJornada).map(Number).sort((a, b) => a - b);
  let acum = 0, ultima = 0;
  for (const n of ns) { ultima = amarillasDelPartido(porJornada[n]); acum += ultima; }
  const resto = acum % CICLO_AMARILLAS;
  return { acum, resto, apercibido: resto === CICLO_AMARILLAS - 1, sancionado: acum > 0 && resto === 0 && ultima > 0 };
}
