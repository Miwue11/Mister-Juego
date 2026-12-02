// Hoja con los puntos de un jugador en la jornada: nota de cada fuente (cronistas, SofaScore) y total.
import { Escudo, Foto, Hoja, PosTag, Pts } from "../../components/ui.jsx";
import { CORTO, FUENTES, pesoFuentes } from "../../../shared/reglas.js";
import { coma, nombreEq } from "./partidos-utils.js";

// De dónde salen los puntos de un jugador en la jornada: cada fuente de la fórmula de la liga con su peso.
export function PuntosJugador({ j, id, onClose }) {
  const p = { ...(j.porId[id] || {}), id };
  const v = j.puntosEnVivo[id];
  const eq = p.eq ?? v?.eq;
  const m = (j.actual?.partidos || []).find(x => x.local === eq || x.visitante === eq);
  const pesos = pesoFuentes(j.pesos);
  const empezado = m && m.estado !== "fixture";
  const vivo = m && empezado && m.estado !== "played";
  return (
    <Hoja title={`${p.n || "Jugador"} (J${j.actual?.numero ?? ""})`} onClose={onClose}>
      <div className="pj-cab">
        <Escudo eq={eq} size={30} /><span className="jfoto big"><Foto p={p} grande /></span><PosTag pos={p.pos ?? v?.pos} />
      </div>
      {m && (
        <div className="pj-partido">
          <span><Escudo eq={m.local} size={22} />{nombreEq(j, m.local)}</span>
          <b>{empezado ? `${m.golesLocal ?? 0} – ${m.golesVisitante ?? 0}` : "vs"}</b>
          <span>{nombreEq(j, m.visitante)}<Escudo eq={m.visitante} size={22} /></span>
        </div>
      )}
      <div className="pj-mezcla">
        <div className="pj-tit"><b>Puntuación</b><Pts v={v?.jugado ? v.pts : null} className="pj-total" /></div>
        {Object.entries(pesos).map(([k, w]) => {
          const x = v?.fuentes?.[k];
          return (
            <div key={k} className="pj-fila">
              <span>{FUENTES[k]} <small>({coma(w)} %)</small>{k === "sofascore" && v?.nota != null && <small className="nota"> nota {coma(v.nota)}</small>}</span>
              {x != null ? <Pts v={x} /> : <b><small>{!v?.jugado ? "–" : vivo && k !== "sofascore" ? "al acabar" : "pendiente"}</small></b>}
            </div>
          );
        })}
        {v?.jugado && v.provisional && (
          <p className="note">{Object.keys(v.fuentes || {}).length
            ? `Faltan notas: de momento cuentan solo ${Object.keys(v.fuentes).map(k => CORTO[k]).join(", ")}. Los cronistas puntúan unas horas después del partido.`
            : "Aún no hay notas: valen provisionalmente los puntos de Mister."}</p>
        )}
        {!v?.jugado && <p className="note">{empezado ? "No ha jugado (todavía)." : "Su partido no ha empezado."}</p>}
      </div>
    </Hoja>
  );
}
