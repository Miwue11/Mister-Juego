// Sistema de puntuación: mezcla de cronistas y SofaScore según la fórmula de la liga.

// ---------- Sistema de puntuación ----------
// Cada liga monta su fórmula con grupos, como en una operación: cada grupo vale un % del total y, dentro,
// cada fuente vale un % del grupo. Ej.: 50 % × (Marca, AS y MD a partes iguales) + 50 % × SofaScore.
// Marca, AS, MD y SofaScore salen de FutbolFantasy (notas/j{n}), ya pasados a puntos fantasy. Los puntos
// de Mister solo se usan de reserva (en directo y mientras no haya ninguna nota del jugador).
export const FUENTES = { marca: "Cronistas Marca", as: "Cronistas AS", md: "Cronistas Mundo Deportivo", sofascore: "SofaScore" };
export const CORTO = { marca: "Marca", as: "AS", md: "MD", sofascore: "SofaScore" };
const CRONISTAS = { marca: 34, as: 33, md: 33 };
const POR_DEFECTO = { grupos: [{ peso: 50, fuentes: CRONISTAS }, { peso: 50, fuentes: { sofascore: 100 } }] };
export const PRESETS_PUNTUACION = [
  ["Cronistas 50 % + SofaScore 50 %", POR_DEFECTO],
  ["Los 4 a partes iguales", { grupos: ["marca", "as", "md", "sofascore"].map(k => ({ peso: 25, fuentes: { [k]: 100 } })) }],
  ["Solo cronistas", { grupos: [{ peso: 100, fuentes: CRONISTAS }] }],
  ["Cronistas 75 % + SofaScore 25 %", { grupos: [{ peso: 75, fuentes: CRONISTAS }, { peso: 25, fuentes: { sofascore: 100 } }] }],
  ["Solo SofaScore", { grupos: [{ peso: 100, fuentes: { sofascore: 100 } }] }]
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
export function puntosEventos(eventos = [], pos) {
  let p = 0;
  for (const e of eventos || []) {
    if (e.c === "goal") p += GOL_POR_PUESTO[pos] || 3;
    else if (e.c === "penalty") p += 3;
    else if (e.c === "second_yellow" || e.c === "double") p -= 3;
    else if (e.c === "red") p -= 6;
  }
  return p;
}

export const usaNotas = esquema => (esquema?.grupos || []).length > 0;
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
export function aplicarMezcla(map, notas = {}, esquema = POR_DEFECTO) {
  const grupos = esquema?.grupos || POR_DEFECTO.grupos;
  const out = {};
  for (const [id, d] of Object.entries(map)) {
    if (!d.jugado) { out[id] = d; continue; }
    // En directo los cronistas aún no han puntuado, pero SofaScore sí (nota en vivo → puntos con la tabla de
    // Mister): vale como su fuente mientras FutbolFantasy no publique la suya.
    const enVivo = d.sofa != null && !Number.isFinite(+notas[id]?.sofascore);
    const n = enVivo ? { ...(notas[id] || {}), sofascore: d.sofa } : (notas[id] || {});
    let total = 0, pesoTotal = 0, completo = !enVivo;
    const fuentes = {};
    for (const g of grupos) {
      let s = 0, w = 0;
      for (const [k, v] of Object.entries(g.fuentes)) {
        const x = n[k];
        if (x == null || !Number.isFinite(+x)) { completo = false; continue; }
        s += v * x; w += v; fuentes[k] = +x;
      }
      if (!w) continue;
      total += g.peso * (s / w); pesoTotal += g.peso;
    }
    out[id] = pesoTotal ? { ...d, pts: Math.round(total / pesoTotal), mister: d.pts, fuentes, provisional: !completo }
      : { ...d, provisional: true, mister: d.pts, fuentes: {} };
  }
  return out;
}
