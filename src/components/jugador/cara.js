// Dirección del dibujo de un jugador según su forma, o null si no tiene.
import indice from "../../lib/caras/indice.json";
import { estadoForma } from "../../lib/forma.js";

export function caraDe(p) {
  const version = indice[p?.id];
  if (!version) return null;
  const estado = estadoForma(p.r);
  return { estado, url: `${import.meta.env.BASE_URL}caras/${p.id}-${estado}.webp?v=${version}` };
}
