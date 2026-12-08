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

// AS como lo puntúa Mister: nota base de la crónica (−2, 2, 6 o 10) + los puntos de los eventos del jugador (goles, tarjetas),
// que suman igual a todas las fuentes. FutbolFantasy no da «Mister AS», solo «Biwenger Picas» (as), que unas veces ya trae
// los eventos y otras no, y «Mister Mixto» (media de AS y SofaScore, con redondeos).
const BASES = [-2, 2, 6, 10];
const resto4 = x => ((x % 4) + 4) % 4;

// Valores posibles de AS según Biwenger y los eventos (ev): el mismo si ya los trae (su base es válida) o sumándolos si no.
function porEventos(picas, ev) {
  if (!Number.isFinite(picas) || !Number.isFinite(ev)) return [];
  const c = [];
  if (BASES.includes(picas - ev)) c.push(picas);
  if (BASES.includes(picas) && ev !== 0) c.push(picas + ev);
  return c;
}
const masCerca = (lista, objetivo) => [...lista].sort((a, b) => Math.abs(a - objetivo) - Math.abs(b - objetivo))[0];

// Sin eventos conocidos: 2 × mixto − sofascore (±2) y el resto de Marca y MD entre 4 (iguales si no hay AS imposible).
function porMixto(notas) {
  const { as: picas, mixto, sofascore, marca, md } = notas;
  const deMixto = 2 * mixto - sofascore;
  const posibles = [-2, -1, 0, 1, 2].map(d => deMixto + d);
  const r = Number.isFinite(marca) && Number.isFinite(md) && resto4(marca) === resto4(md) ? resto4(marca) : null;
  const validos = r === null ? posibles : posibles.filter(x => resto4(x) === r);
  if (Number.isFinite(picas) && validos.includes(picas)) return picas;
  return masCerca(validos, deMixto) ?? (Number.isFinite(picas) && Math.abs(picas - deMixto) <= 1 ? picas : deMixto);
}

// ev: puntos de los eventos del jugador en el partido (puntosEventos de las reglas), si se conocen.
export function asDeMister(notas, ev) {
  const { as: picas, mixto, sofascore } = notas;
  const { mixto: _, ...resto } = notas;
  const hayMixto = Number.isFinite(mixto) && Number.isFinite(sofascore);
  const c = porEventos(picas, ev);
  if (c.length) return { ...resto, as: c.length === 1 || !hayMixto ? c[0] : masCerca(c, 2 * mixto - sofascore) };
  return hayMixto ? { ...resto, as: porMixto(notas) } : resto;
}
