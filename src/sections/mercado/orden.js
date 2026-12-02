// Utilidades del mercado: criterios de orden de la lista y «hace cuánto» para las ofertas.


export const ORDEN_M = { valor: ["Valor", p => p.valor], pts: ["Puntos", p => p.pts || 0], avg: ["Media", p => p.avg || 0], sube: ["Sube hoy", p => (p.v || 0) - (p.vp || 0)], sale: ["Sale antes", p => -(p.hasta || 9e15)] };

// «hace 5 min», «hace 2 h»… para las ofertas.
export const hace = ts => {
  const m = Math.round((Date.now() - ts) / 6e4);
  return m < 60 ? `hace ${Math.max(1, m)} min` : `hace ${Math.round(m / 60)} h`;
};
