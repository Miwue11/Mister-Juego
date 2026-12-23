// Sistema de puntuación: mezcla de cronistas y SofaScore según la fórmula de la liga.

// ---------- Sistema de puntuación ----------
// Cada liga monta su fórmula con grupos, como en una operación: cada grupo vale un % del total y, dentro,
// cada fuente vale un % del grupo. Ej.: 50 % × (Marca, AS y MD a partes iguales) + 50 % × SofaScore.
// Marca, AS, MD y SofaScore salen de FutbolFantasy (notas/j{n}), ya pasados a puntos fantasy. Los puntos
// de Mister solo se usan de reserva (en directo y mientras no haya ninguna nota del jugador).
export const FUENTES = { marca: "Cronistas Marca", as: "Cronistas AS", md: "Cronistas Mundo Deportivo", sofascore: "SofaScore", mpr: "MPR (experimental)" };
export const CORTO = { marca: "Marca", as: "AS", md: "MD", sofascore: "SofaScore", mpr: "MPR" };
const CRONISTAS = { marca: 34, as: 33, md: 33 };
const POR_DEFECTO = { grupos: [{ peso: 50, fuentes: CRONISTAS }, { peso: 50, fuentes: { sofascore: 100 } }] };
export const PRESETS_PUNTUACION = [
  ["Cronistas 50 % + SofaScore 50 %", POR_DEFECTO],
  ["Los 4 a partes iguales", { grupos: ["marca", "as", "md", "sofascore"].map(k => ({ peso: 25, fuentes: { [k]: 100 } })) }],
  ["Solo cronistas", { grupos: [{ peso: 100, fuentes: CRONISTAS }] }],
  ["Cronistas 75 % + SofaScore 25 %", { grupos: [{ peso: 75, fuentes: CRONISTAS }, { peso: 25, fuentes: { sofascore: 100 } }] }],
  ["Mixto 2 de Mister: AS 25 + Marca 25 + SofaScore 50", { grupos: [{ peso: 50, fuentes: { as: 50, marca: 50 } }, { peso: 50, fuentes: { sofascore: 100 } }] }],
  ["Solo SofaScore", { grupos: [{ peso: 100, fuentes: { sofascore: 100 } }] }],
  // MPR: puntos del método propio (nota de ESPN → puntos + eventos + asistencias; sync/mpr/). Experimental.
  ["MPR experimental (solo)", { grupos: [{ peso: 100, fuentes: { mpr: 100 } }] }],
  ["Mixto 2 de Mister 50 % + MPR 50 %", { grupos: [{ peso: 25, fuentes: { as: 50, marca: 50 } }, { peso: 25, fuentes: { sofascore: 100 } }, { peso: 50, fuentes: { mpr: 100 } }] }]
];

// Normaliza lo guardado: { grupos: [{ peso, fuentes: { clave: % } }] }. Lo antiguo (pesos sueltos) pasa a un grupo por fuente.
export function pesosDe(c) {
  const p = c?.puntuacion;
  let grupos = Array.isArray(p?.grupos) ? p.grupos : null;
  if (!grupos && p) grupos = Object.keys(FUENTES).filter(k => +p[k] > 0).map(k => ({ peso: +p[k], fuentes: { [k]: 100 } }));
  grupos = (grupos || []).map(g => ({ peso: +g.peso || 0, fuentes: Object.fromEntries(Object.keys(FUENTES).filter(k => +(g.fuentes || {})[k] > 0).map(k => [k, +g.fuentes[k]])) }))
    .filter(g => g.peso > 0 && Object.keys(g.fuentes).length);
  return grupos.length ? { grupos } : POR_DEFECTO;
}
// Peso de cada fuente sobre el total de la fórmula, en %: { marca: 17, as: 16,5, … }.
export function pesoFuentes(esquema = POR_DEFECTO) {
  const grupos = esquema?.grupos || POR_DEFECTO.grupos;
  const tot = grupos.reduce((a, g) => a + g.peso, 0) || 1;
  const out = {};
  for (const g of grupos) {
    const dentro = Object.values(g.fuentes).reduce((a, b) => a + b, 0) || 1;
    for (const [k, v] of Object.entries(g.fuentes)) out[k] = (out[k] || 0) + Math.round((g.peso / tot) * (v / dentro) * 1000) / 10;
  }
  return out;
}
// Puntos de Mister por lo que hace un jugador (iguales para todas las fuentes): gol según el puesto,
// penalti marcado +3, doble amarilla −3 y roja −6. Es la tabla con la que Mister suma a la nota de cada fuente.
export const GOL_POR_PUESTO = { 1: 6, 2: 5, 3: 4, 4: 3 };
// Puntos de un evento suelto ("goal", "penalty"…) para un jugador de ese puesto (0 si no puntúa).
export const puntosEvento = (c, pos) =>
  c === "goal" ? GOL_POR_PUESTO[pos] || 3 : c === "penalty" ? 3 : c === "second_yellow" || c === "double" ? -3 : c === "red" ? -6 : 0;
export const puntosEventos = (eventos = [], pos) => (eventos || []).reduce((s, e) => s + puntosEvento(e.c, pos), 0);
// Desglose para enseñar: [{ c, n, pts }] por tipo de evento que puntúa (p. ej. 2 goles de un medio → { goal, 2, 8 }).
export function desgloseEventos(eventos = [], pos) {
  const out = {};
  for (const e of eventos || []) {
    const pts = puntosEvento(e.c, pos);
    if (!pts) continue;
    out[e.c] ||= { c: e.c, n: 0, pts: 0 };
    out[e.c].n++; out[e.c].pts += pts;
  }
  return Object.values(out);
}

export const usaNotas = esquema => (esquema?.grupos || []).length > 0;
// Fórmula solo de MPR: ninguna otra fuente cuenta.
export const soloMpr = esquema => usaNotas(esquema) && esquema.grupos.every(g => Object.keys(g.fuentes || {}).every(k => k === "mpr"));
// En una liga solo de MPR, el jugador sin puntos MPR puntúa con el Mixto de Mister: Marca, AS, MD y SofaScore al 25 %.
export const RESERVA_MPR = { grupos: ["marca", "as", "md", "sofascore"].map(k => ({ peso: 25, fuentes: { [k]: 100 } })) };
// ¿Cuenta el MPR en la fórmula, solo o mezclado?
export const usaMpr = esquema => (esquema?.grupos || []).some(g => +g.fuentes?.mpr > 0);
const pct = v => String(Math.round(v * 10) / 10).replace(".", ",");
export function textoPuntuacion(esquema) {
  return esquema.grupos.map(g => {
    const f = Object.entries(g.fuentes);
    const dentro = f.length === 1 ? CORTO[f[0][0]] : `(${f.map(([k, v]) => `${CORTO[k]} ${pct(v)} %`).join(" + ")})`;
    return esquema.grupos.length === 1 ? dentro : `${pct(g.peso)} % × ${dentro}`;
  }).join(" + ");
}

// Cambia los puntos de cada jugador por la fórmula de la liga y los redondea a entero, como Mister (7,5 → 8). Si a un grupo le falta alguna nota se reparte
// entre las que haya; si falta un grupo entero, entre los demás grupos. Sin ninguna nota (los cronistas publican
// horas después) se queda con los de Mister y lo marca como provisional.
// ¿Hay notas de verdad? FutbolFantasy da el partido por terminado con todas las notas a 0 hasta que los
// cronistas publican: eso es «sin notas todavía», no un cero.
export function notasPublicadas(n) {
  const v = Object.values(n || {}).filter(x => Number.isFinite(+x));
  return v.length > 0 && v.some(x => +x !== 0);
}

// Notas de un jugador que valen para puntuar. Un 0 es una nota como otra cualquiera, salvo las cuatro fuentes a 0 a la vez
// y sin ningún «sin calificar»: así llegan de FutbolFantasy antes de publicarse. El MPR es aparte y su 0 siempre vale.
const DE_FUERA = ["marca", "as", "md", "sofascore"];
export function notasValidas(n) {
  if (!n) return {};
  const sinPublicar = !n.sc?.length && DE_FUERA.every(k => n[k] != null && +n[k] === 0);
  return sinPublicar ? Object.fromEntries(Object.entries(n).filter(([k]) => !DE_FUERA.includes(k))) : n;
}

// Puntos de cada jugador con los que se pagó la jornada (juegoJornadas/{n}.jugadores): { id: puntos } de los que jugaron.
export const puntosPagados = map => Object.fromEntries(Object.entries(map).filter(([, d]) => d.jugado).map(([id, d]) => [id, d.pts]));

// Una jornada cerrada enseña los puntos con los que se pagó, aunque una web corrija después alguna nota.
// jj: la jornada de la liga. Las cerradas antes de guardarlos (jj.jugadores) se siguen calculando.
export function conPagados(map, jj) {
  if (!jj?.cerrada || !jj.jugadores) return map;
  return Object.fromEntries(Object.entries(map).map(([id, d]) => [id, id in jj.jugadores ? { ...d, pts: jj.jugadores[id], provisional: false } : d]));
}

// Media de las notas n con los grupos de una fórmula. peso 0 = ninguna de sus fuentes tiene nota.
function mezclar(grupos, n, sc) {
  let total = 0, peso = 0, completo = true;
  const fuentes = {};
  for (const g of grupos) {
    let s = 0, w = 0;
    for (const [k, v] of Object.entries(g.fuentes)) {
      if (sc.includes(k)) continue;
      const x = n[k];
      if (x == null || !Number.isFinite(+x)) { completo = false; continue; }
      s += v * x; w += v; fuentes[k] = +x;
    }
    if (!w) continue;
    total += g.peso * (s / w); peso += g.peso;
  }
  return { total, peso, completo, fuentes };
}

export function aplicarMezcla(map, notas = {}, esquema = POR_DEFECTO) {
  const grupos = esquema?.grupos || POR_DEFECTO.grupos;
  const deReserva = soloMpr(esquema) ? RESERVA_MPR.grupos : null;
  const out = {};
  for (const [id, d] of Object.entries(map)) {
    if (!d.jugado) { out[id] = d; continue; }
    // En directo los cronistas aún no han puntuado, pero SofaScore sí (nota en vivo → puntos con la tabla de
    // Mister): vale como su fuente mientras FutbolFantasy no publique la suya.
    const suyas = notasValidas(notas[id]);
    const enVivo = d.sofa != null && !Number.isFinite(+suyas.sofascore);
    const n = enVivo ? { ...suyas, sofascore: d.sofa } : suyas;
    // Un cronista «sin calificar» (n.sc) se ignora como en el Mixto de Mister: no cuenta ni deja la nota en provisional.
    const sc = Array.isArray(n.sc) ? n.sc : [];
    let r = mezclar(grupos, n, sc);
    const reserva = !r.peso && !!deReserva;
    if (reserva) r = mezclar(deReserva, n, sc);
    out[id] = r.peso ? { ...d, pts: Math.round(r.total / r.peso), mister: d.pts, fuentes: r.fuentes, sc, provisional: reserva || enVivo || !r.completo, ...(reserva ? { reserva } : {}) }
      : { ...d, provisional: true, mister: d.pts, fuentes: {} };
  }
  return out;
}
