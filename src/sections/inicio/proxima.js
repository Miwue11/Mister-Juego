// Utilidades del bloque «Próxima jornada» del inicio: estado de la jornada y textos de hora.
import { enDirecto } from "../jornada/partidos-utils.js";

const TZ = "Europe/Madrid";
const dia = ts => new Date(ts).toLocaleDateString("es-ES", { timeZone: TZ });

// Hora de un partido como en Mister: «Hoy 19:00», «Mañana 21:30» o «7 feb 20:00».
export function horaPartido(ts, ahora = Date.now()) {
  if (!ts) return "Sin fecha";
  const hora = new Date(ts).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit", timeZone: TZ });
  if (dia(ts) === dia(ahora)) return `Hoy ${hora}`;
  if (dia(ts) === dia(ahora + 864e5)) return `Mañana ${hora}`;
  return `${new Date(ts).toLocaleDateString("es-ES", { day: "numeric", month: "short", timeZone: TZ }).replace(".", "")} ${hora}`;
}

// Tiempo que falta en corto: «5h 22m», «2d 4h» o «12m».
export function falta(ts, ahora = Date.now()) {
  const min = Math.max(0, Math.round((ts - ahora) / 6e4));
  const d = Math.floor(min / 1440), h = Math.floor((min % 1440) / 60), m = min % 60;
  return d ? `${d}d ${h}h` : h ? `${h}h ${m}m` : `${m}m`;
}

const jugado = p => p.estado === "played";

// Qué decir de la jornada: «en directo», «terminada» o cuánto falta para el siguiente partido.
export function estadoJornada(partidos, ahora = Date.now()) {
  if (partidos.some(enDirecto)) return { tipo: "directo", texto: "En directo" };
  const siguiente = Math.min(...partidos.filter(p => !jugado(p) && p.ts > ahora).map(p => p.ts));
  if (!Number.isFinite(siguiente)) return { tipo: "fin", texto: "Jornada terminada" };
  const empezada = partidos.some(jugado);
  return { tipo: "espera", texto: `${empezada ? "Sigue" : "Empieza"} en ${falta(siguiente, ahora)}` };
}

// Partidos en el orden de la tira: primero los que están en juego, luego los que faltan y al final los jugados.
export function ordenTira(partidos) {
  const peso = p => (enDirecto(p) ? 0 : jugado(p) ? 2 : 1);
  return [...partidos].sort((a, b) => peso(a) - peso(b) || (a.ts || 0) - (b.ts || 0));
}
