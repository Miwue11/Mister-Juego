// Hoja con los puntos de un jugador en la jornada: nota de cada fuente (cronistas, SofaScore) y total, más el MPR defensa experimental aparte.
import { Escudo, Foto, Hoja, PosTag, Pts } from "../ui.jsx";
import { CORTO, FUENTES, RESERVA_MPR, desgloseEventos, pesoFuentes } from "../../../shared/reglas.js";
import { Eventos } from "./Eventos.jsx";
import { MprCompleto } from "./MprCompleto.jsx";
import { Icono } from "../Iconos.jsx";
import { coma, nombreEq } from "../../lib/partidos/partidos.js";

const ICONO_EV = { goal: "balon", penalty: "porteria", second_yellow: "cruz", double: "cruz", red: "cruz" };
const TEXTO_EV = { goal: "gol", penalty: "penalti", second_yellow: "doble amarilla", double: "doble amarilla", red: "roja" };

// Cómo se forma la nota de una fuente, como en Mister: «2 nota + 4 gol» (los eventos suman igual en todas).
function Desglose({ base, extras }) {
  return (
    <small className="pj-desglose">
      {base} nota{extras.map(e => (
        <span key={e.c}> {e.pts >= 0 ? "+" : "−"} <Icono n={ICONO_EV[e.c]} /> {Math.abs(e.pts)} {TEXTO_EV[e.c]}{e.n > 1 ? ` ×${e.n}` : ""}</span>
      ))}
    </small>
  );
}

// De dónde salen los puntos de un jugador en la jornada: cada fuente de la fórmula de la liga con su peso.
export function PuntosJugador({ j, id, onClose }) {
  const p = { ...(j.porId[id] || {}), id };
  const v = j.puntosEnVivo[id];
  const eq = p.eq ?? v?.eq;
  const m = (j.actual?.partidos || []).find(x => x.local === eq || x.visitante === eq);
  const pesos = pesoFuentes(v?.reserva ? RESERVA_MPR : j.pesos);   // sin MPR en una liga solo de MPR: las cuatro de Mister
  const empezado = m && m.estado !== "fixture";
  const vivo = m && empezado && m.estado !== "played";
  const yo = Object.values(m?.jugadores || {}).flat().find(x => String(x.id) === String(id));
  const extras = desgloseEventos(yo?.eventos, p.pos ?? v?.pos);
  const sumaExtras = extras.reduce((s, e) => s + e.pts, 0);
  return (
    <Hoja title={`${p.n || "Jugador"} (J${j.actual?.numero ?? ""})`} onClose={onClose}>
      <div className="pj-cab">
        <Escudo eq={eq} size={30} /><span className="jfoto big"><Foto p={p} grande /></span><PosTag pos={p.pos ?? v?.pos} />
        <Eventos ev={yo?.eventos} />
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
              <span>{FUENTES[k]} <small>({coma(w)} %)</small>{k === "sofascore" && v?.nota != null && <small className="nota"> nota {coma(v.nota)}</small>}
                {x != null && extras.length > 0 && <Desglose base={x - sumaExtras} extras={extras} />}</span>
              {x != null ? <Pts v={x} /> : <b><small>{!v?.jugado ? "–" : v.sc?.includes(k) ? "sin calificar" : vivo && k !== "sofascore" ? "al acabar" : "pendiente"}</small></b>}
            </div>
          );
        })}
        {v?.jugado && v.provisional && (
          <p className="note">{Object.keys(v.fuentes || {}).length
            ? `Provisional: solo ${Object.keys(v.fuentes).map(k => CORTO[k]).join(", ")}`
            : "Provisional: puntos de Mister"}</p>
        )}
        {!v?.jugado && <p className="note">{empezado ? "No ha jugado (todavía)." : "Su partido no ha empezado."}</p>}
      </div>
      <MprCompleto numero={j.actual?.numero} id={String(id)} />
    </Hoja>
  );
}
