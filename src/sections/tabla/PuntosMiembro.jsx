// Puntos de un miembro jornada a jornada, como el perfil de un rival en Mister: una tira «J10 55 pts…»
// y, debajo, su once de la jornada elegida con los puntos de cada jugador.
import { useMemo, useState } from "react";
import { useJuego } from "../../state/JuegoProvider.jsx";
import { useWatchCol } from "../../state/useWatch.js";
import { puntosDe, useJornadaVista } from "../../state/jornadaVista.js";
import { Detalle } from "../../components/jornada/Detalle.jsx";

// Jornadas en las que jugó el miembro, de la más antigua a la actual: { n, pts } (pts null si sigue en juego).
export function tiraDe(docs, m) {
  return (docs || []).filter(d => d.alineaciones?.[m])
    .map(d => ({ n: +d.id, pts: d.cerrada ? (d.puntos?.[m] ?? 0) : null }))
    .filter(x => Number.isFinite(x.n)).sort((a, b) => a.n - b.n);
}

export function PuntosMiembro({ m, n0 }) {
  const j = useJuego();   // siempre la liga completa: cada jornada se carga aparte
  const docs = useWatchCol(j.codigo ? `ligas/${j.codigo}/juegoJornadas` : null);
  const tira = useMemo(() => tiraDe(docs, m), [docs, m]);
  const [n, setN] = useState(n0 || j.actual?.numero);
  const r = puntosDe(useJornadaVista(j, n))?.[m];
  return (
    <>
      <div className="tira" role="tablist" aria-label="Jornadas">
        {tira.map(x => (
          <button key={x.n} type="button" role="tab" aria-selected={x.n === n} className={`tj ${x.n === n ? "on" : ""}`} onClick={() => setN(x.n)}>
            <b>J{x.n}</b><small>{x.pts == null ? "en juego" : `${x.pts} pts`}</small>
          </button>
        ))}
      </div>
      {r ? <><p className="vacio-corto">{r.total} puntos en la jornada {n}</p><Detalle j={j} r={r} /></>
        : <p className="vacio-corto">Sin once en la jornada {n}</p>}
    </>
  );
}
