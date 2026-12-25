// Etiqueta con el papel de un jugador en la alineación: Titular, Banquillo o No convocado.
import { PAPEL } from "../sections/equipo/papeles.js";

export function PapelTag({ papel }) {
  const p = PAPEL[papel];
  return p ? <span className={`tag ${p.cls}`}>{p.texto}</span> : null;
}
