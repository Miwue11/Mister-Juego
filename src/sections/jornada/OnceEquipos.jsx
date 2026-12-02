// Alineaciones de los dos equipos de un partido en el campo, como en Mister: antes del partido la probable
// (o la confirmada en cuanto la publican) y, en juego o al acabar, los titulares con sus puntos y quién entró.
// Bajo cada jugador sale de quién es en la liga (antes) o sus puntos (en juego).
import { useState } from "react";
import { Campo } from "../../components/Campo.jsx";
import { Segmented } from "../../components/Segmented.jsx";
import { PosTag, Pts } from "../../components/ui.jsx";
import { displayName } from "../../lib/format.js";
import { Eventos } from "./Partido.jsx";
import { nombreEq, ptsDe } from "./partidos-utils.js";
import { TEXTO_ONCE, formacionDe, onceDe } from "./onces.js";

// Selector de equipo y su once en el campo.
export function OnceEquipos({ j, m, onVer }) {
  const [eq, setEq] = useState(m.local);
  const o = onceDe(m, eq);
  const enJuego = o.tipo === "titulares";
  const dueno = id => j.fichajes?.[id]?.dueno;
  // Ficha de cada jugador para el campo (foto y nombre de la pool; si no está, el nombre que da Mister).
  const porId = Object.fromEntries(o.once.map(p => [p.id, { ...(j.porId[p.id] || {}), id: p.id, pos: p.pos, n: j.porId[p.id]?.n || p.nombre }]));
  const dato = p => {
    if (enJuego) { const v = ptsDe(j, p.id); return v == null ? "–" : `${v} pts`; }
    const d = dueno(p.id);
    return d ? displayName(d) : "Libre";
  };
  return (
    <div className="onces">
      <Segmented options={[m.local, m.visitante].map(e => ({ value: e, label: nombreEq(j, e) || "Equipo" }))} value={eq} onChange={setEq} />
      {!o.tipo ? <p className="note">Mister aún no ha publicado la alineación de este equipo.</p> : <>
        <p className={`once-tipo ${o.tipo}`}>{TEXTO_ONCE[o.tipo]}{o.tipo === "probable" ? " · puede cambiar hasta ~1 h antes" : ""}</p>
        <Campo formacion={formacionDe(o.once)} titulares={o.once.map(p => p.id)} porId={porId} onHueco={() => {}} onJugador={onVer} dato={dato} soloVer />
        {o.entraron.length > 0 && <>
          <h3><span>Entraron desde el banquillo</span><span>{o.entraron.length}</span></h3>
          {o.entraron.map(p => (
            <button key={p.id} type="button" className="mini-j" onClick={() => onVer(p.id)}>
              <PosTag pos={p.pos} /><span className="pn">{p.nombre || j.porId[p.id]?.n}<Eventos ev={p.eventos} /></span><Pts v={ptsDe(j, p.id)} />
            </button>
          ))}
        </>}
      </>}
    </div>
  );
}
