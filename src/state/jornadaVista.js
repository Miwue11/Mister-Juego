// Ver cualquier jornada como la que toca: sus partidos (jornadas/{n}, que guarda la app de cláusulas),
// el once de cada uno (juegoJornadas/{n}) y los puntos con la fórmula de la liga.
import { useMemo } from "react";
import { aplicarMezcla, conPagados, estadoEquipos, mapaPuntos, onceIdeal, puntuar, usaNotas } from "../../shared/reglas.js";
import { useWatchDoc } from "./useWatch.js";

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
      puntosEnVivo: conPagados(aplicarMezcla(mapaPuntos(actual.partidos), notas?.jugadores || {}, j.pesos), jj) };
  }, [j, n, propia, doc, jj, notas]);
}

// Puntos de cada miembro en la jornada vista (los guardados si ya está cerrada).
export function puntosDe(j) {
  const jj = j.jornadaJuego;
  if (!jj?.alineaciones) return null;
  // Once ideal con la puntuación de la liga (el mismo que se ve en el Inicio y con el que se cobra el premio).
  const idealIds = new Set((onceIdeal(j.puntosEnVivo)?.jugadores || []).map(p => String(p.id)));
  const out = {};
  for (const [m, al] of Object.entries(jj.alineaciones)) {
    const r = jj.cerrada ? { total: jj.puntos?.[m] ?? 0, detalle: jj.detalle?.[m] || [] } : puntuar(al, j.puntosEnVivo, { capitan: j.config.capitan, suplentes: j.config.suplentes, estados: estadoEquipos(j.actual?.partidos) });
    out[m] = { ...r, total: al.cero ? 0 : r.total, cero: al.cero, al, ideal: r.detalle.filter(x => idealIds.has(String(x.quien))).length };
  }
  return out;
}
