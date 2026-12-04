// Qué jornada enseñar al abrir la sección: la que está en juego o, si no, la próxima en empezar.
import { enDirecto } from "./partidos.js";

// Jornada «en vigor» al entrar: la que tiene partidos en directo; si no, la que empieza antes de las que
// están por jugar (adelantadas incluidas); si no, la que da Mister.
export function jornadaPorDefecto(j0) {
  const cand = [j0.actual, ...(j0.enCurso || [])].filter(x => x?.numero);
  const ahora = Date.now();
  const vivo = cand.find(x => (x.partidos || []).some(enDirecto));
  if (vivo) return vivo.numero;
  const prox = cand.map(x => ({ n: x.numero, t: Math.min(...(x.partidos || []).map(p => p.ts).filter(t => t > ahora)) })).filter(x => Number.isFinite(x.t)).sort((a, b) => a.t - b.t)[0];
  return prox?.n ?? j0.actual?.numero;
}
