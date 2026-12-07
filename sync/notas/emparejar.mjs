// Emparejado por nombre de los jugadores de FutbolFantasy con los de Mister, y conversión de la nota del AS.
import { norm } from "./futbolfantasy.mjs";

// Empareja los jugadores de FutbolFantasy con los de Mister del mismo partido (por nombre).
const tokens = s => new Set(norm(s).split(" ").filter(w => w.length > 1));
export function parecido(a, b) {
  const A = tokens(a), B = tokens(b);
  if (!A.size || !B.size) return 0;
  let c = 0;
  for (const w of A) if (B.has(w)) c++;
  return c / Math.min(A.size, B.size);
}
export function emparejar(ff, mister, valor = f => f.notas) {
  const out = {};
  const usados = new Set();
  const cand = ff.map(f => {
    const opciones = mister.map(m => {
      const nm = norm(m.nombre);
      const exacto = nm === norm(f.nombre) || nm === norm(f.corto) || nm === norm(f.slug.replace(/-/g, " "));
      const s = exacto ? 2 : Math.max(parecido(m.nombre, f.nombre), parecido(m.nombre, f.corto), parecido(m.nombre, f.slug.replace(/-/g, " ")));
      return { m, s };
    }).filter(o => o.s >= 0.5).sort((a, b) => b.s - a.s);
    return { f, opciones };
  }).sort((a, b) => (b.opciones[0]?.s || 0) - (a.opciones[0]?.s || 0));
  for (const { f, opciones } of cand) {
    const libre = opciones.filter(o => !usados.has(o.m.id));
    if (!libre.length) continue;
    // Si hay empate entre dos de Mister con la misma puntuación, mejor no adivinar.
    if (libre.length > 1 && libre[0].s === libre[1].s && libre[0].s < 2) continue;
    usados.add(libre[0].m.id);
    out[libre[0].m.id] = valor(f);
  }
  return out;
}

// El partido de Mister que más nombres comparte con el de FutbolFantasy (al menos 5), o null.
export function partidoDeMister(conNota, misterJug) {
  let mejor = null, max = 0;
  for (const m of misterJug) {
    const c = conNota.filter(f => m.jugadores.some(j => parecido(j.nombre, f.nombre) >= 0.5 || parecido(j.nombre, f.corto) >= 0.5)).length;
    if (c > max) { max = c; mejor = m; }
  }
  return max >= 5 ? mejor : null;
}

// AS como lo puntúa Mister. FutbolFantasy no da «Mister AS», pero sí «Mister Mixto» (media de AS y SofaScore),
// así que AS de Mister = 2 × mixto − sofascore (±1 por el redondeo del mixto). Biwenger Picas suele coincidir y
// no tiene ese redondeo: se usa si cuadra con esa cuenta; si no (Biwenger no contó un gol, por ejemplo), la cuenta.
export function asDeMister(notas) {
  const { as: picas, mixto, sofascore } = notas;
  const { mixto: _, ...resto } = notas;
  if (!Number.isFinite(mixto) || !Number.isFinite(sofascore)) return resto;
  const deMixto = 2 * mixto - sofascore;
  return { ...resto, as: Number.isFinite(picas) && Math.abs(picas - deMixto) <= 1 ? picas : deMixto };
}
