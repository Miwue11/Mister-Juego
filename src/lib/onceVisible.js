// Con la jornada en juego, de los rivales se ve el once que está puntuando (el fijado) y no el que
// ya estén preparando para la siguiente. El tuyo se queda como lo tienes guardado.
export function equiposVisibles(equipos, jornadaJuego, me) {
  const fijados = jornadaJuego?.alineaciones;
  if (!fijados || jornadaJuego.cerrada) return equipos;
  return Object.fromEntries(Object.entries(equipos).map(([m, e]) => [m, m !== me && fijados[m] ? { ...e, alineacion: fijados[m] } : e]));
}

// Si tienes un once preparado para la jornada siguiente (privado), ese es el tuyo en la app.
export const conMiBorrador = (equipos, me, borrador) =>
  borrador?.alineacion && equipos[me] ? { ...equipos, [me]: { ...equipos[me], alineacion: borrador.alineacion } } : equipos;

// ¿Lo que guardes ahora va aparte? Sí con una jornada en juego, o si ya tienes uno preparado.
export const oncePrivado = (abiertas, borrador) => !!borrador?.alineacion || (abiertas || []).some(x => x.alineaciones);
