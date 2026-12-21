// Líneas de la crónica de una jornada, en el mismo orden en la tarjeta y en la imagen para compartir.
// Función pura: recibe la crónica, cómo nombrar a un jugador y devuelve { clave, icono, tono, k, quien, v };
// la línea del ganador lleva además sus puntos (cifra) y el premio (extra) para destacarlos.
import { formatMillions } from "../format.js";

const coma = x => String(x).replace(".", ",");

export function lineasCronica(c, nombreJugador) {
  if (!c) return [];
  return [
    c.ganador && { clave: "gana", icono: "trofeo", tono: "oro", cifra: coma(c.ganador.pts), extra: `+${formatMillions(c.ganador.premio)}`, k: "Gana", quien: c.ganador.m, v: `${coma(c.ganador.pts)} pts y +${formatMillions(c.ganador.premio)}` },
    c.fichaje && { clave: "fichaje", icono: "estrella", tono: "cobre", k: "Fichaje de la semana", quien: c.fichaje.m, v: `${nombreJugador(c.fichaje.id)}: ${coma(c.fichaje.pts)} pts por ${formatMillions(c.fichaje.precio)}` },
    c.banquillazo && { clave: "banquillo", icono: "reloj", tono: "oro", k: "Banquillazo", quien: c.banquillazo.m, v: `${coma(c.banquillazo.pts)} pts en el banquillo` },
    c.capitan && { clave: "capitan", icono: "bajada", tono: "mal", k: "Capitán gafado", quien: c.capitan.m, v: `${nombreJugador(c.capitan.id)}: ${coma(c.capitan.pts)} pts` },
    c.sube && { clave: "sube", icono: "pase", tono: "bien", k: "Sube", quien: c.sube.m, v: `${c.sube.de}º → ${c.sube.a}º en la general` },
    c.baja && { clave: "baja", icono: "bajada", tono: "mal", k: "Baja", quien: c.baja.m, v: `${c.baja.de}º → ${c.baja.a}º en la general` }
  ].filter(Boolean);
}
