// Utilidades del Inicio: agrupar eventos en tarjetas y el «hace 3d».
const TRANS = new Set(["fichaje", "clausulazo", "venta", "traspaso", "cesion"]);
// Cada evento cae en un grupo; los seguidos del mismo grupo van en la misma tarjeta.
const grupoDe = e => (TRANS.has(e.tipo) ? "trans" : e.tipo === "clausula" ? "clausula" : e.tipo + ":" + e.id);
const HUECO = 12 * 36e5; // dos tandas separadas más de 12 h son tarjetas distintas

// «5 min», «7h», «3d».
export function hace(ts) {
  const s = Math.max(0, (Date.now() - (ts || 0)) / 1000);
  if (s < 3600) return `${Math.max(1, Math.round(s / 60))} min`;
  if (s < 86400) return `${Math.round(s / 3600)}h`;
  return `${Math.round(s / 86400)}d`;
}

// Junta los eventos seguidos del mismo tipo (como Mister: «Nuevas transacciones», «Fin de la jornada»…).
export function agrupar(eventos) {
  const out = [];
  for (const e of eventos) {
    const g = grupoDe(e), ult = out[out.length - 1];
    if (ult && ult.g === g && ult.items[ult.items.length - 1].ts - e.ts < HUECO) ult.items.push(e);
    else out.push({ g, items: [e] });
  }
  return out;
}
