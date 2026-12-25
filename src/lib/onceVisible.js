// Con la jornada en juego, de los rivales se ve el once que está puntuando (el fijado) y no el que
// ya estén preparando para la siguiente. El tuyo se queda como lo tienes guardado.
export function equiposVisibles(equipos, jornadaJuego, me) {
  const fijados = jornadaJuego?.alineaciones;
  if (!fijados || jornadaJuego.cerrada) return equipos;
  return Object.fromEntries(Object.entries(equipos).map(([m, e]) => [m, m !== me && fijados[m] ? { ...e, alineacion: fijados[m] } : e]));
}
