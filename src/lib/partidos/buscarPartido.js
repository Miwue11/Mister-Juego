// Encuentra un partido por sus dos equipos: primero en la jornada en vigor y después en el calendario.
// Devuelve { n, m } o null.
export function buscarPartido(actual, calendario, local, visitante) {
  const es = m => m.local === local && m.visitante === visitante;
  const enVigor = (actual?.partidos || []).find(es);
  if (enVigor) return { n: actual.numero, m: enVigor };
  for (const [n, jor] of Object.entries(calendario?.jornadas || {})) {
    const m = (jor.partidos || []).find(es);
    if (m) return { n: +n, m };
  }
  return null;
}
