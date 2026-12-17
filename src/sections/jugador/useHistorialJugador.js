// Historial de un jugador para su pantalla: sus jornadas con los puntos de la liga y las tarjetas de cada una, y el ciclo de amarillas.
import { useMemo } from "react";
import { cicloAmarillas } from "../../lib/partidos/tarjetas.js";
import { useHistorialLiga } from "./useHistorialLiga.js";

// `conLiga` es true cuando los puntos son los de la liga (si no usa notas, quedan los de Mister).
export function useHistorialJugador(j, id, ficha) {
  const hist = useHistorialLiga(j, id, ficha?.jornadas);
  const jornadas = useMemo(() => (ficha?.jornadas || []).map(x => ({ ...x, ev: hist.eventos[x.n], ...(hist.pts && hist.pts[x.n] != null ? { pts: hist.pts[x.n] } : {}) })), [ficha, hist]);
  const ciclo = useMemo(() => cicloAmarillas(hist.eventos), [hist.eventos]);
  return { jornadas, ciclo, conLiga: !!hist.pts };
}
