// Cuándo merece la pena leer un partido de ESPN: mientras se juega y durante HORAS_REVISION después (las estadísticas
// se corrigen). Fuera de eso no se hace ninguna llamada. Y qué días de ESPN hay que mirar para una jornada.
export const HORAS_REVISION = 36;

export const fechaEspn = ts => new Date(ts).toISOString().slice(0, 10).replaceAll("-", "");

// Días (YYYYMMDD, UTC) de los partidos de la jornada de Mister (`ts` en ms), solo los que ya han podido empezar.
export function fechasDeJornada(partidos, ahora) {
  return [...new Set((partidos || []).filter(p => p.ts && p.ts <= ahora + 36e5).map(p => fechaEspn(p.ts)))];
}

export function tocaLeer(evento, ahora) {
  if (evento.estado === "in") return true;
  return evento.estado === "post" && ahora - evento.ts < HORAS_REVISION * 36e5;
}
