// Sorteo del mercado: elige qué jugadores entran cada día, con reparto fijo por niveles y puestos.
import { cfg } from "../../../shared/reglas.js";
import { now } from "../base.mjs";

// Mercado equilibrado: cada día entran la mitad de los jugadores, con un reparto fijo por niveles
// (como mucho una estrella, y ninguna en los primeros días de la liga) y sin amontonar un puesto.
let diasLiga = 0;
export const fijarDiasLiga = d => { diasLiga = d; };

const NIVELES = [
  { min: 15e6, max: Infinity, n: () => (diasLiga >= 3 && Math.random() < 0.4 ? 1 : 0) },
  { min: 8e6, max: 15e6, n: () => 2 },
  { min: 3e6, max: 8e6, n: () => 3 },
  { min: 0, max: 3e6, n: () => 99 }
];

export function sortear(lista, n, porPuesto, tope) {
  const bolsa = lista.map(p => ({ p, w: Math.sqrt(Math.max(p.v, 2e5)) * (1 + Math.max(0, p.pts) / 40) }));
  const out = [];
  while (out.length < n && bolsa.length) {
    const total = bolsa.reduce((a, b) => a + b.w, 0);
    let r = Math.random() * total, i = 0;
    while ((r -= bolsa[i].w) > 0 && i < bolsa.length - 1) i++;
    const { p } = bolsa.splice(i, 1)[0];
    if ((porPuesto[p.pos] || 0) >= tope[p.pos]) continue;
    porPuesto[p.pos] = (porPuesto[p.pos] || 0) + 1;
    out.push(p);
  }
  return out;
}

export function tanda(s, ocupados, cuantos) {
  // Los que no han puntuado y valen poco no salen, salvo los fichajes recientes (s.nuevos).
  const libres = s.pool.filter(p => !ocupados.has(p.id) && (p.pts > 0 || p.v >= 1e6 || s.nuevos?.has(String(p.id))));
  const porPuesto = {};
  // Tope por puesto proporcional al tamaño de la tanda (8 → 2 PT, 3 DF, 3 MC, 2 DL).
  const tope = { 1: Math.ceil(cuantos * 0.15) + 1, 2: Math.ceil(cuantos * 0.3) + 1, 3: Math.ceil(cuantos * 0.35) + 1, 4: Math.ceil(cuantos * 0.25) + 1 };
  const elegidos = [];
  for (const nivel of NIVELES) {
    const quedan = cuantos - elegidos.length;
    if (quedan <= 0) break;
    const n = Math.min(nivel.n(), quedan);
    elegidos.push(...sortear(libres.filter(p => p.v >= nivel.min && p.v < nivel.max && !elegidos.includes(p)), n, porPuesto, tope));
  }
  elegidos.forEach(p => ocupados.add(p.id));
  return elegidos;
}

export function rellenar(s, items, c, hasta, cuantos) {
  const ocupados = new Set([...Object.keys(s.fichajes), ...items.map(i => i.id)]);
  const faltan = cuantos ?? Math.max(0, cfg(c).tamMercado - items.filter(i => !i.vendedor).length);
  return tanda(s, ocupados, faltan).map(p => ({ id: p.id, desde: now, hasta, vendedor: null }));
}

// Rotación escalonada: cada jugador de la liga dura 48 h y cada cierre se va la mitad del mercado.
// Si tras un cierre (o tras una baja que vacía o llena el mercado de golpe) faltan jugadores que caduquen
// en el próximo cierre, parte de los nuevos se apuntan a ese cierre en vez de al siguiente, para que el
// mercado vuelva a renovarse a medias cada 24 h.
export function escalonar(nuevos, quedan, objetivo, cierre1, cierre2) {
  const mitad = Math.ceil(objetivo / 2);
  const yaEnCierre1 = quedan.filter(i => !i.vendedor && i.hasta && i.hasta <= cierre1 + 6e4).length;
  let faltan = Math.max(0, mitad - yaEnCierre1);
  return nuevos.map(i => (faltan-- > 0 ? { ...i, hasta: cierre1 } : { ...i, hasta: cierre2 }));
}
