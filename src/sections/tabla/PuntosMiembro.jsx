// Equipo de un miembro jornada a jornada, como el perfil de un rival en Mister: una tira «J10 55 pts…»
// y, debajo, su once de la jornada elegida en el campo con los puntos de cada jugador. Si la jornada
// aún no tiene once fijado, su equipo actual.
import { useMemo, useState } from "react";
import { useJuego } from "../../state/JuegoProvider.jsx";
import { useWatchCol } from "../../state/useWatch.js";
import { puntosDe, useJornadaVista } from "../../state/jornadaVista.js";
import { OnceCampo } from "../../components/jornada/OnceCampo.jsx";
import { EquipoMiembro, ListaMiembro } from "../../components/EquipoMiembro.jsx";
import { useAbrirDesdeHoja } from "../../state/useAbrirDesdeHoja.js";

// Jornadas en las que jugó el miembro, de la más antigua a la actual: { n, pts } (pts null si sigue en juego).
export function tiraDe(docs, m) {
  return (docs || []).filter(d => d.alineaciones?.[m])
    .map(d => ({ n: +d.id, pts: d.cerrada ? (d.puntos?.[m] ?? 0) : null }))
    .filter(x => Number.isFinite(x.n)).sort((a, b) => a.n - b.n);
}

export function PuntosMiembro({ m, n0 }) {
  const abrir = useAbrirDesdeHoja();
  const j = useJuego();   // siempre la liga completa: cada jornada se carga aparte
  const docs = useWatchCol(j.codigo ? `ligas/${j.codigo}/juegoJornadas` : null);
  const tira = useMemo(() => tiraDe(docs, m), [docs, m]);
  const [n, setN] = useState(n0 || j.actual?.numero);
  const jv = useJornadaVista(j, n);
  const r = puntosDe(jv)?.[m];
  return (
    <>
      <div className="tira" role="tablist" aria-label="Jornadas">
        {tira.map(x => (
          <button key={x.n} type="button" role="tab" aria-selected={x.n === n} className={`tj ${x.n === n ? "on" : ""}`} onClick={() => setN(x.n)}>
            <b>J{x.n}</b><small>{x.pts == null ? "en juego" : `${x.pts} pts`}</small>
          </button>
        ))}
      </div>
      {r ? <><p className="vacio-corto">{r.total} puntos en la jornada {n}</p><OnceCampo j={jv} r={r} /><ListaMiembro j={j} m={m} onJugador={p => abrir(p.id)} /></>
        : <EquipoMiembro j={j} m={m} onJugador={p => abrir(p.id)} />}
    </>
  );
}
