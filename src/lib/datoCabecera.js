// Dato vivo bajo el título de la cabecera (DESIGN.md, «Cabecera»): una línea útil de cada sección en lugar
// de una frase de ayuda. Puro: recibe la sección y los datos que ya tiene el juego.
import { primerPartido } from "../../shared/reglas.js";

// Hora de cierre del mercado de la liga, como «17:00».
const horaCierre = config => `${String(config?.cierreHora ?? 17).padStart(2, "0")}:00`;

// «6 d», «1 d 5 h», «5 h» o «40 min»: con tres días o más sobran las horas.
function enCuanto(ms) {
  const min = Math.max(1, Math.floor(ms / 6e4)), h = Math.floor(min / 60), d = Math.floor(h / 24);
  return d ? `${d} d${d < 3 && h % 24 ? ` ${h % 24} h` : ""}` : h ? `${h} h` : `${min} min`;
}

// Primer partido de la próxima jornada en empezar (adelantados incluidos): entonces se cierra el once.
function cierreDelOnce(calendario, ahora) {
  const t = Math.min(...Object.values(calendario || {}).map(c => primerPartido(c?.partidos || [])).filter(x => x > ahora));
  return Number.isFinite(t) ? t : null;
}

// Cuánto falta para que se cierre el once o, con él ya fijado, la jornada en juego.
function datoEquipo({ jornada, enJuego, calendario, ahora }) {
  if (enJuego) return `Jornada ${jornada} en juego`;
  const cierre = cierreDelOnce(calendario, ahora);
  return cierre ? `El once cierra en ${enCuanto(cierre - ahora)}` : null;
}

// La línea de cada sección; si no hay dato propio, el nombre de la liga.
export function datoCabecera(tab, { liga, config, jornada, enJuego, calendario, jugadores, ahora = Date.now() } = {}) {
  const nombre = liga?.nombre || "";
  const total = Object.keys(calendario || {}).length;
  if (tab === "mercado") return `Cierra a las ${horaCierre(config)}`;
  if ((tab === "tabla" || tab === "jornada") && jornada) return `Jornada ${jornada}${total >= jornada ? ` de ${total}` : ""}`;
  if (tab === "equipo") return datoEquipo({ jornada, enJuego, calendario, ahora }) || nombre;
  if (tab === "jugadores" && jugadores) return `${jugadores} jugadores de LaLiga`;
  return nombre;
}
