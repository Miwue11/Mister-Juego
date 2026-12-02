// Ver cualquier jornada como la que toca: sus partidos (jornadas/{n}, que guarda la app de cláusulas),
// el once de cada uno (juegoJornadas/{n}) y los puntos con la fórmula de la liga.
import { useMemo } from "react";
import { aplicarMezcla, estadoEquipos, mapaPuntos, puntuar, usaNotas } from "../../shared/reglas.js";
import { useWatchDoc } from "./JuegoProvider.jsx";

// Datos de la jornada n (partidos, alineaciones fijadas y notas) en el mismo formato que la actual.
export function useJornadaVista(j, n) {
  const propia = !n || n === j.actual?.numero;
  const doc = useWatchDoc(!propia ? "jornadas/" + n : null);
  const jj = useWatchDoc(!propia && j.codigo ? `ligas/${j.codigo}/juegoJornadas/${n}` : null);
  const notas = useWatchDoc(!propia && usaNotas(j.pesos) ? "notas/j" + n : null);
  return useMemo(() => {
    if (propia) return j;
    const actual = doc?.partidos?.length ? doc : { numero: n, partidos: j.calendario?.jornadas?.[n]?.partidos || [] };
    return { ...j, actual, jornadaJuego: jj || null, otra: n, cargando: doc === undefined,
      puntosEnVivo: aplicarMezcla(mapaPuntos(actual.partidos), notas?.jugadores || {}, j.pesos) };
  }, [j, n, propia, doc, jj, notas]);
}

// Puntos de cada miembro en la jornada vista (los guardados si ya está cerrada).
export function puntosDe(j) {
  const jj = j.jornadaJuego;
  if (!jj?.alineaciones) return null;
  const idealIds = new Set((j.actual?.ideal?.jugadores || []).map(p => p.id));
  const out = {};
  for (const [m, al] of Object.entries(jj.alineaciones)) {
    const r = jj.cerrada ? { total: jj.puntos?.[m] ?? 0, detalle: jj.detalle?.[m] || [] } : puntuar(al, j.puntosEnVivo, { capitan: j.config.capitan, suplentes: j.config.suplentes, estados: estadoEquipos(j.actual?.partidos) });
    out[m] = { ...r, total: al.cero ? 0 : r.total, cero: al.cero, al, ideal: r.detalle.filter(x => idealIds.has(x.quien)).length };
  }
  return out;
}
