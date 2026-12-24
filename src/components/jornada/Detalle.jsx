// Once de un miembro en una jornada con los puntos de cada jugador; de dónde salen se ve en la ficha de cada
// uno. Lo usa «Puntos de cada uno».
import { Jugador, Pts } from "../ui.jsx";
import { useAbrirJugador } from "../../state/pantallaJugador.js";
import { nombreCorto } from "../../lib/format.js";
import { pendienteDe } from "../../lib/partidos/pendiente.js";

// Once de un miembro en la jornada con los puntos de cada jugador.
export function Detalle({ j, r }) {
  const abrir = useAbrirJugador();
  return (
    <div className="detalle-once">
      {r.detalle.map(d => {
        const p = { ...j.porId[d.quien], id: d.quien };
        const vp = j.puntosEnVivo[d.quien];
        return <Jugador key={d.id} p={p} tipo="puntos" onClick={() => abrir(d.quien)}
          sub={<>{d.cap && <span className="cap">C</span>}{d.quien !== d.id && <span className="tag v">Entra por {nombreCorto(j.porId[d.id]?.n)}</span>}{vp?.empezado && !vp?.acabado && <span className="tag a">En juego</span>}</>}
          right={<Pts v={vp?.empezado || d.pts ? d.pts : null} pendiente={pendienteDe(j, d.quien)} className="big" />} />;
      })}
      {!r.detalle.length && <p className="note">Sin titulares</p>}
    </div>
  );
}
