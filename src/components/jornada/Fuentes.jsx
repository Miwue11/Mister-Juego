// Fuentes de los puntos de un jugador (cronistas, SofaScore o Mister) en pequeño.

// Sigla corta de cada fuente de notas.
export const SIGLA = { mister: "Mis", marca: "MAR", as: "AS", md: "MD", sofascore: "SOF", mpr: "MPR" };

// De dónde salen los puntos de este jugador en la mezcla de la liga.
export function Fuentes({ f, prov }) {
  const e = Object.entries(f);
  if (!e.length) return <small className="fuentes">esperando notas</small>;
  return <small className="fuentes">{e.map(([k, v]) => `${SIGLA[k]} ${String(v).replace(".", ",")}`).join(" · ")}{prov ? " · faltan" : ""}</small>;
}
