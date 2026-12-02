// Utilidades de los partidos: formato de fechas y puntos, estado del partido y si está en directo.
import { Todos } from "./Partido.jsx";

export const coma = v => String(v).replace(".", ",");

export const nombreEq = (j, eq) => j.laliga?.equipos?.[eq]?.nombre || "";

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

export const fecha = ts => new Date(ts).toLocaleString("es-ES", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Madrid" });

export const diaDe = ts => new Date(ts).toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/Madrid" });

// En directo: empezado, sin acabar y de hoy (un aplazado o suspendido de hace semanas no cuenta).
export const enDirecto = p => p.estado && !"played fixture postponed suspended cancelled".split(" ").includes(p.estado) && p.ts > Date.now() - 5 * 36e5 && p.ts < Date.now() + 6e5;

// Tira de jornadas (J1…J38) para elegir cuál ver: la elegida resaltada, ✓ si ya se jugó, la fecha si está
// por jugar, punto rojo si hay algún partido en directo y borde amarillo si empieza con partidos adelantados.
export const diaCorto = ts => new Date(ts).toLocaleDateString("es-ES", { weekday: "short", day: "numeric", timeZone: "Europe/Madrid" }).replace(",", "");

// Todos los que juegan, como en Mister: cada equipo en su columna, debajo de su escudo, por puestos
// (PT, DF, MC, DL) y con sus goles, tarjetas y cambios.
export const ORDEN_POS = { 1: 0, 2: 1, 3: 2, 4: 3 };
