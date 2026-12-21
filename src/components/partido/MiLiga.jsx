// Pestaña «Mi liga» de un partido: qué jugadores de la liga juegan en él, de quién son y sus puntos.
import { PosTag, Pts } from "../ui.jsx";
import { displayName, nombreCorto } from "../../lib/format.js";
import { memberStyle } from "../../lib/members.js";
import { ptsDe } from "../../lib/partidos/partidos.js";
import { puntosOnceActual } from "../../lib/partidos/onceActual.js";

// Quién juega de cada miembro en este partido (sus titulares, o el suplente que entra por uno).
// Si el árbitro aún no ha fijado los onces de la jornada, se usa el que cada uno tiene guardado.
export function MiLiga({ j, m, pts: fijados, onVer }) {
  const pts = fijados || puntosOnceActual(j);
  if (!pts) return <p className="vacio-corto">Sin alineaciones de la liga en esta jornada</p>;
  const eqDe = (al, id) => al.equipos?.[id] ?? j.porId[id]?.eq ?? j.puntosEnVivo[id]?.eq;
  const juega = new Set([m.local, m.visitante]);
  const cajas = Object.entries(pts).map(([mb, r]) => ({
    mb, lista: r.detalle.filter(d => juega.has(eqDe(r.al, d.quien)))
  })).filter(c => c.lista.length);
  if (!cajas.length) return <p className="vacio-corto">Nadie de la liga juega este partido</p>;
  return (
    <div className="cajas-liga">
      {cajas.map(({ mb, lista }) => (
        <div key={mb} className={`caja-liga ${mb === j.me ? "me" : ""}`} style={memberStyle(mb)}>
          <span className="quien">{displayName(mb)}</span>
          {lista.map(d => {
            const p = j.porId[d.quien] || {};
            const v = ptsDe(j, d.quien);
            return (
              <button key={d.quien} type="button" className="mini-j" onClick={() => onVer(d.quien)}>
                <PosTag pos={p.pos ?? j.puntosEnVivo[d.quien]?.pos} />
                <span className="pn"><span className="pn-t">{nombreCorto(p.n) || d.quien}</span>{d.cap && <span className="cap">C</span>}{d.quien !== d.id && <small> (entra)</small>}</span>
                <Pts v={v == null ? null : d.cap ? v * 2 : v} />
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}
