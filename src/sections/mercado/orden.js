// Utilidades del mercado: criterios de orden de la lista y «hace cuánto» para las ofertas.
import { subidaDeHoy } from "../../lib/subida.js";

export const ORDEN_M = { valor: ["Valor", p => p.valor], pts: ["Puntos", p => p.pts || 0], avg: ["Media", p => p.avg || 0], sube: ["Sube hoy", subidaDeHoy], sale: ["Sale antes", p => -(p.hasta || 9e15)] };

// «hace 5 min», «hace 2 h»… para las ofertas.
export const hace = ts => {
  const m = Math.floor((Date.now() - ts) / 6e4);
  if (m < 1) return "ahora";
  return m < 60 ? `hace ${m} min` : `hace ${Math.floor(m / 60)} h`;
};
