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

// AS como lo puntúa Mister: nota base de la crónica + los puntos de los eventos del jugador (goles, penaltis, tarjetas),
// que suman igual a todas las fuentes. Según las reglas de Mister, la base solo puede ser −2, 2, 6, 10 o 14 (0 a 4 picas)
// o 0 (sin calificar). FutbolFantasy no da «Mister AS», solo «Biwenger Picas» (as), que unas veces ya trae los eventos
// y otras no. Se elige primero la BASE correcta y luego se aplican los eventos:
//   · si as − ev es una base válida, as ya trae los eventos;  · si as es una base válida, hay que sumárselos.
// Cuando caben las dos lecturas, decide la que mejor reproduce el «Mister Mixto» (media de las 4 fuentes) y el «Mixto 2»
// (AS 25 % + Marca 25 % + SofaScore 50 %) que publica FutbolFantasy, redondeados como Mister (0,5 sube).
const BASES = [-2, 0, 2, 6, 10, 14];
const redondeo = x => Math.floor(x + 0.5);

// Lecturas posibles de la nota de AS: [{ base, as }] con base válida.
function lecturas(picas, ev) {
  if (!Number.isFinite(picas) || !Number.isFinite(ev)) return [];
  const l = [];
  if (BASES.includes(picas - ev)) l.push({ base: picas - ev, as: picas });
  if (ev !== 0 && BASES.includes(picas)) l.push({ base: picas, as: picas + ev });
  return l;
}

// Diferencia entre lo que daría ese AS y los mixtos publicados (0 = los reproduce).
function error(as, n) {
  const { marca, md, sofascore, mixto, mixto2 } = n;
  let e = 0;
  if (Number.isFinite(mixto) && [marca, md, sofascore].every(Number.isFinite)) e += Math.abs(redondeo((as + marca + md + sofascore) / 4) - mixto);
  if (Number.isFinite(mixto2) && [marca, sofascore].every(Number.isFinite)) e += Math.abs(redondeo(0.25 * as + 0.25 * marca + 0.5 * sofascore) - mixto2);
  return e;
}

// ev: puntos de los eventos del jugador en el partido (puntosEventos de las reglas), si se conocen.
export function asDeMister(notas, ev) {
  const { mixto: _m, mixto2: _m2, ...resto } = notas;
  const l = lecturas(notas.as, ev);
  if (!l.length) return resto;
  const mejor = [...l].sort((a, b) => error(a.as, notas) - error(b.as, notas))[0];
  return { ...resto, as: mejor.as };
}

// «Sin calificar» (SC): un cronista que no puntúa al jugador (o aún no ha publicado) llega de FutbolFantasy como 0 + los
// eventos. Una nota real nunca lo es (base −2, 2, 6, 10 o 14), salvo una roja sobre 2 picas (6 − 6 = 0). Como en el Mixto de
// Mister, un SC se ignora y se promedia solo con los que sí puntúan: se quita de las notas y se apunta en `sc`.
const CRONISTAS = ["marca", "as", "md"];
const esSC = (v, ev) => v === (ev || 0) || (v === 0 && !BASES.includes(-(ev || 0)));
export function sinCalificar(notas, ev) {
  const sc = CRONISTAS.filter(k => Number.isFinite(notas[k]) && esSC(notas[k], ev));
  if (!sc.length) return notas;
  const resto = Object.fromEntries(Object.entries(notas).filter(([k]) => !sc.includes(k)));
  return { ...resto, sc };
}
