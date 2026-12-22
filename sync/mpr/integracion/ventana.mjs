// Cuándo merece la pena leer un partido de ESPN: mientras se juega y durante HORAS_REVISION después (las estadísticas
// se corrigen). Fuera de eso no se hace ninguna llamada. Y qué días de ESPN hay que mirar para una jornada.
export const HORAS_REVISION = 36;
const H = 36e5;

export const fechaEspn = ts => new Date(ts).toISOString().slice(0, 10).replaceAll("-", "");

// Días (YYYYMMDD, UTC) de los partidos de la jornada de Mister (`ts` en ms), solo los que ya han podido empezar.
export function fechasDeJornada(partidos, ahora) {
  return [...new Set((partidos || []).filter(p => p.ts && p.ts <= ahora + 36e5).map(p => fechaEspn(p.ts)))];
}

// ¿Se juega o se ha jugado hace poco? Con un día de margen sobre HORAS_REVISION, por si ESPN y Mister no dan la misma hora.
const reciente = (p, ahora) => p.ts > 0 && p.ts <= ahora + H && ahora - p.ts < (HORAS_REVISION + 24) * H;
export const partidosRecientes = (partidos, ahora) => (partidos || []).filter(p => reciente(p, ahora));

// Jornadas que leer: la actual y cualquier otra con un partido reciente (adelantado, aplazado o la que acaba de terminar).
export function jornadasALeer(actual, calendario, ahora) {
  const otras = Object.entries(calendario || {}).filter(([n, j]) => +n !== actual && partidosRecientes(j?.partidos, ahora).length).map(([n]) => +n);
  return [...(actual ? [actual] : []), ...otras.sort((a, b) => a - b)];
}

// Partidos de Mister que pueden ser ese de ESPN: los que empiezan a menos de un día. Sin esto, un adelantado de otra jornada se
// confundiría con el partido que juega esta semana el mismo equipo.
export const cercanos = (partidos, ts) => (partidos || []).filter(p => !(p.ts > 0) || Math.abs(p.ts - ts) < 24 * H);

export function tocaLeer(evento, ahora) {
  if (evento.estado === "in") return true;
  return evento.estado === "post" && ahora - evento.ts < HORAS_REVISION * 36e5;
}
