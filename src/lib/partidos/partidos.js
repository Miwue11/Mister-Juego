// Utilidades de los partidos: formato de fechas y puntos, estado del partido y si está en directo.
import { bloqueJornada, primerPartido, CANCELADO } from "../../../shared/reglas.js";

// Número con coma decimal.
export const coma = v => String(v).replace(".", ",");

// Nombre de un equipo de LaLiga.
export const nombreEq = (j, eq) => j.laliga?.equipos?.[eq]?.nombre || "";

// Texto del estado del partido (minuto, «Final», hora…).
export function estadoTexto(m) {
  if (m.estado === "played") return "Fin";
  if (m.estado === "fixture") return m.ts ? new Date(m.ts).toLocaleString("es-ES", { weekday: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Madrid" }) : "";
  return m.minutoTexto || (m.minuto != null ? `${m.minuto}'` : "En juego");
}

// Puntos que se enseñan de un jugador: los de la fórmula de la liga; «–» si aún no ha jugado.
export function ptsDe(j, id) {
  const v = j.puntosEnVivo[id];
  return v?.jugado ? v.pts : null;
}

// Fecha y hora corta en Madrid.
export const fecha = ts => new Date(ts).toLocaleString("es-ES", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Madrid" });

// Día largo en Madrid («miércoles, 2 de diciembre»).
export const diaDe = ts => new Date(ts).toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/Madrid" });

// En directo: empezado, sin acabar y de hoy (un aplazado o suspendido de hace semanas no cuenta).
export const enDirecto = p => p.estado && !"played fixture postponed suspended".split(" ").includes(p.estado) && !CANCELADO.has(p.estado) && p.ts > Date.now() - 5 * 36e5 && p.ts < Date.now() + 6e5;

// Día corto para la tira de jornadas («mié 2»).
export const diaCorto = ts => new Date(ts).toLocaleDateString("es-ES", { weekday: "short", day: "numeric", timeZone: "Europe/Madrid" }).replace(",", "");

// Orden de los puestos en las listas: PT, DF, MC, DL.
export const ORDEN_POS = { 1: 0, 2: 1, 3: 2, 4: 3 };

// Jornada con partidos adelantados que aún no ha empezado su bloque principal.
export const esAdelantada = (ps = []) => bloqueJornada(ps).adelantados.length > 0 && !(primerPartido(bloqueJornada(ps).principal) <= Date.now());
