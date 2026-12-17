// Dato vivo bajo el título de la cabecera (DESIGN.md, «Cabecera»): una línea útil de cada sección en lugar
// de una frase de ayuda. Puro: recibe la sección y los datos que ya tiene el juego.

// Hora de cierre del mercado de la liga, como «17:00».
const horaCierre = config => `${String(config?.cierreHora ?? 17).padStart(2, "0")}:00`;

// La línea de cada sección; si no hay dato propio, el nombre de la liga.
export function datoCabecera(tab, { liga, config, jornada, jugadores } = {}) {
  const nombre = liga?.nombre || "";
  if (tab === "mercado") return `Cierra a las ${horaCierre(config)}`;
  if ((tab === "tabla" || tab === "jornada") && jornada) return `Jornada ${jornada}`;
  if (tab === "jugadores" && jugadores) return `${jugadores} jugadores de LaLiga`;
  return nombre;
}
