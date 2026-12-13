// Once de un miembro en una jornada con los puntos de cada jugador y de dónde salen (cronistas,
// SofaScore o Mister). Lo usan la clasificación de la jornada y el perfil de cada miembro.
import { Jugador, Pts } from "../ui.jsx";
import { Fuentes } from "./Fuentes.jsx";
import { useAbrirJugador } from "../../state/pantallaJugador.js";
import { pendienteDe } from "../../lib/partidos/pendiente.js";

// Once de un miembro en la jornada con los puntos de cada jugador.
export function Detalle({ j, r }) {
  const abrir = useAbrirJugador();
  return (
    <div className="stack" style={{ padding: "0 0 10px 32px" }}>
      {r.detalle.map(d => {
        const p = { ...j.porId[d.quien], id: d.quien };
        const vp = j.puntosEnVivo[d.quien];
        return <Jugador key={d.id} p={p} onClick={() => abrir(d.quien)}
          sub={<>{d.cap && <span className="cap">C</span>}{d.quien !== d.id && <span className="tag v">Entra por {j.porId[d.id]?.n}</span>}{vp?.empezado && !vp?.acabado && <span className="tag a">En juego</span>}</>}
          right={<span className="pts-mezcla"><Pts v={vp?.empezado || d.pts ? d.pts : null} pendiente={pendienteDe(j, d.quien)} className="big" />{vp?.fuentes && <Fuentes f={vp.fuentes} prov={vp.provisional} />}</span>} />;
      })}
      {!r.detalle.length && <p className="note">Sin titulares</p>}
    </div>
  );
}
