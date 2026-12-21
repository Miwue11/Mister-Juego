// Resumen de la temporada a partir de las jornadas cerradas: puntos y jornadas ganadas de cada miembro,
// récords, mejores y peores fichajes (puntos que te han dado desde que llegaron frente a lo que costaron),
// puntos por millón de cada plantilla y el cara a cara entre cada pareja. Función pura (la usa el árbitro).

const M = 1e6;
const redondear = x => Math.round(x * 10) / 10;

// Puntos, jornadas jugadas y ganadas y mejor jornada de cada miembro.
function miembrosDe(jornadas) {
  const out = {};
  for (const j of jornadas) for (const [m, pts] of Object.entries(j.puntos || {})) {
    const r = (out[m] ||= { pts: 0, jugadas: 0, ganadas: 0, mejor: null });
    r.pts += pts; r.jugadas++;
    if (j.premios?.[m]?.puesto === 1) r.ganadas++;
    if (!r.mejor || pts > r.mejor.pts) r.mejor = { n: j.numero, pts };
  }
  return out;
}

// La jornada con más puntos de la temporada y quien más jornadas ha ganado.
function recordsDe(jornadas, miembros) {
  let jornada = null;
  for (const j of jornadas) for (const [m, pts] of Object.entries(j.puntos || {})) if (!jornada || pts > jornada.pts) jornada = { m, n: j.numero, pts };
  const [m, r] = Object.entries(miembros).sort((a, b) => b[1].ganadas - a[1].ganadas || b[1].pts - a[1].pts)[0] || [];
  return { jornada, ganadas: m && r.ganadas ? { m, n: r.ganadas } : null };
}

// Puntos que cada jugador ha dado a su dueño actual (como titular, capitán sin doblar).
function puntosPorJugador(jornadas, fichajes) {
  const out = {};
  for (const j of jornadas) for (const [m, det] of Object.entries(j.detalle || {})) for (const d of det || []) {
    const f = fichajes[d.quien];
    if (f?.dueno === m) out[d.quien] = (out[d.quien] || 0) + (d.cap ? d.pts / 2 : d.pts);
  }
  return out;
}

// Mejores y peores fichajes por puntos por millón (los peores, solo de 2 M para arriba).
function fichajesDe(jornadas, fichajes) {
  const pts = puntosPorJugador(jornadas, fichajes);
  const lista = Object.entries(fichajes).filter(([, f]) => f.dueno && f.compra > 0)
    .map(([id, f]) => ({ id, m: f.dueno, pts: pts[id] || 0, precio: f.compra, porM: redondear((pts[id] || 0) / (f.compra / M)) }));
  const mejores = lista.filter(x => x.pts > 0).sort((a, b) => b.porM - a.porM).slice(0, 3);
  const peores = lista.filter(x => x.precio >= 2 * M).sort((a, b) => a.porM - b.porM || b.precio - a.precio).slice(0, 3);
  return { mejores, peores };
}

// Cara a cara: cara[a][b] = jornadas en las que a sacó más puntos que b.
function caraDe(jornadas) {
  const cara = {};
  for (const j of jornadas) {
    const ps = Object.entries(j.puntos || {});
    for (const [a, pa] of ps) for (const [b, pb] of ps) if (a !== b && pa > pb) { cara[a] ||= {}; cara[a][b] = (cara[a][b] || 0) + 1; }
  }
  return cara;
}

// jornadas: [{ numero, puntos, detalle, premios }] cerradas; valores: { m: valor de la plantilla }.
export function resumenTemporada(jornadas, fichajes = {}, valores = {}) {
  const orden = [...jornadas].sort((a, b) => a.numero - b.numero);
  const miembros = miembrosDe(orden);
  for (const [m, r] of Object.entries(miembros)) r.porMillon = valores[m] > 0 ? redondear(r.pts / (valores[m] / M)) : null;
  return { hasta: orden.at(-1)?.numero || 0, jornadas: orden.length, miembros, records: recordsDe(orden, miembros), fichajes: fichajesDe(orden, fichajes), cara: caraDe(orden) };
}
