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
// así que AS de Mister ≈ 2 × mixto − sofascore, con ±2 por el redondeo del mixto y de SofaScore. Biwenger Picas suele coincidir pero
// a veces no cuenta un gol. Para no dar notas imposibles se usa que la nota base de cada cronista solo puede ser
// −2, 2, 6 o 10 y que los goles y tarjetas suman lo mismo a todos: AS, Marca y MD dan el mismo resto al dividir entre 4.
// Entre los valores posibles (cuenta ±2) se toma el que tiene el resto de Marca y MD, y Biwenger si es uno de ellos.
const resto4 = x => ((x % 4) + 4) % 4;
export function asDeMister(notas) {
  const { as: picas, mixto, sofascore, marca, md } = notas;
  const { mixto: _, ...resto } = notas;
  if (!Number.isFinite(mixto) || !Number.isFinite(sofascore)) return resto;
  const deMixto = 2 * mixto - sofascore;
  const posibles = [deMixto - 2, deMixto - 1, deMixto, deMixto + 1, deMixto + 2];
  const r = Number.isFinite(marca) && Number.isFinite(md) && resto4(marca) === resto4(md) ? resto4(marca) : null;
  const validos = r === null ? posibles : posibles.filter(x => resto4(x) === r);
  if (Number.isFinite(picas) && validos.includes(picas)) return { ...resto, as: picas };
  const cerca = [...validos].sort((a, b) => Math.abs(a - deMixto) - Math.abs(b - deMixto))[0];
  return { ...resto, as: cerca ?? (Number.isFinite(picas) && Math.abs(picas - deMixto) <= 1 ? picas : deMixto) };
}
