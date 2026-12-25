// Qué jornadas se ven en Equipo y cuál está elegida: la que está en juego (once fijado) y, a su lado,
// la siguiente para ir preparándola. Sin nada en juego, solo la que viene.
import { useState } from "react";
import { siguienteJornada } from "../../lib/partidos/siguienteJornada.js";

export function useJornadaEquipo(j) {
  const [elegida, setElegida] = useState(null);
  const jj = j.jornadaJuego;
  const fijada = jj?.alineaciones && !jj.cerrada ? jj.alineaciones[j.me] : null;
  const enJuego = fijada ? { numero: jj.numero, partidos: j.actual?.partidos || [] } : null;
  const prox = siguienteJornada(j.actual, j.calendario?.jornadas, j.config.desdeJornada || 0);
  const pestanas = [enJuego, prox && prox.numero !== enJuego?.numero ? prox : null].filter(Boolean);
  const sel = pestanas.find(p => p.numero === elegida) || pestanas[0] || null;
  // La alineación fijada solo manda mientras se mira la jornada en juego.
  return { pestanas, sel, elegir: setElegida, fija: sel && sel.numero === enJuego?.numero ? fijada : null };
}
