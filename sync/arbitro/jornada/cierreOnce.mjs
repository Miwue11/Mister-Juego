// Hasta cuándo se puede cambiar el once: el primer partido de la jornada más próxima (actual o adelantada)
// que puntúa en la liga y aún no tiene el once fijado. null si no hay ninguna a la vista.
// Lo publica el árbitro en juego/arbitro.cierreOnce y lo comprueban las reglas (onceAbierto).
import { firstMatch, jornadasEnCurso } from "../base.mjs";

export function cierreOnce(s) {
  const desde = s.config?.desdeJornada || 0;
  const inicios = jornadasEnCurso(s)
    .filter(j => j.numero >= desde && !s.fijadas?.has(j.numero))
    .map(firstMatch).filter(t => Number.isFinite(t) && t > 0);
  return inicios.length ? Math.min(...inicios) : null;
}
