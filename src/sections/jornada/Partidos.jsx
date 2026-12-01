// Partidos de la jornada, como en Mister: marcador, quién juega de cada uno de la liga («Mi liga»)
// y todos los jugadores de cada equipo («Todos»). Al tocar un jugador se ve de dónde salen sus puntos.
import { useState } from "react";
import { Card, Empty } from "../../components/Card.jsx";
import { Segmented } from "../../components/Segmented.jsx";
import { Escudo, Foto, Hoja, Miembro, PosTag } from "../../components/ui.jsx";
import { displayName } from "../../lib/format.js";
import { memberStyle } from "../../lib/members.js";
import { CORTO, FUENTES, pesoFuentes } from "../../../shared/reglas.js";

const coma = v => String(v).replace(".", ",");
const nombreEq = (j, eq) => j.laliga?.equipos?.[eq]?.nombre || "";

function estadoTexto(m) {
  if (m.estado === "played") return "Fin";
  if (m.estado === "fixture") return m.ts ? new Date(m.ts).toLocaleString("es-ES", { weekday: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Madrid" }) : "";
  return m.minutoTexto || (m.minuto != null ? `${m.minuto}'` : "En juego");
}

// Puntos que se enseñan de un jugador: los de la fórmula de la liga; «–» si aún no ha jugado.
function ptsDe(j, id) {
  const v = j.puntosEnVivo[id];
  return v?.jugado ? v.pts : null;
}

export function Partidos({ j, pts }) {
  const [ver, setVer] = useState(null);
  const partidos = j.actual?.partidos || [];
  if (!partidos.length) return <Empty>Aún no hay partidos de esta jornada.</Empty>;
  return (
    <>
      {partidos.map(m => <Partido key={m.id} j={j} m={m} pts={pts} onVer={setVer} />)}
      {ver && <PuntosJugador j={j} id={ver} onClose={() => setVer(null)} />}
    </>
  );
}

function Partido({ j, m, pts, onVer }) {
  const [vista, setVista] = useState("liga");
  const empezado = m.estado !== "fixture";
  return (
    <Card>
      <div className="marcador">
        <span className="eq"><Escudo eq={m.local} size={40} /><b>{nombreEq(j, m.local)}</b></span>
        <span className="res">
          <b>{empezado ? `${m.golesLocal ?? 0} : ${m.golesVisitante ?? 0}` : "vs"}</b>
          <small className={!empezado || m.estado === "played" ? "" : "vivo"}>{estadoTexto(m)}</small>
        </span>
        <span className="eq"><Escudo eq={m.visitante} size={40} /><b>{nombreEq(j, m.visitante)}</b></span>
      </div>
      <Segmented options={[{ value: "liga", label: "Mi liga" }, { value: "todos", label: "Todos" }]} value={vista} onChange={setVista} />
      {vista === "liga" ? <MiLiga j={j} m={m} pts={pts} onVer={onVer} /> : <Todos j={j} m={m} onVer={onVer} />}
    </Card>
  );
}

// Quién juega de cada miembro en este partido (sus titulares, o el suplente que entra por uno).
function MiLiga({ j, m, pts, onVer }) {
  if (!pts) return <p className="note">Las alineaciones de la liga se ven cuando empieza la jornada.</p>;
  const eqDe = (al, id) => al.equipos?.[id] ?? j.porId[id]?.eq ?? j.puntosEnVivo[id]?.eq;
  const juega = new Set([m.local, m.visitante]);
  const cajas = Object.entries(pts).map(([mb, r]) => ({
    mb, lista: r.detalle.filter(d => juega.has(eqDe(r.al, d.quien)))
  })).filter(c => c.lista.length);
  if (!cajas.length) return <p className="note">Nadie de la liga tiene titulares en este partido.</p>;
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
                <span className="pn">{p.n || d.quien}{d.cap && <span className="cap">C</span>}{d.quien !== d.id && <small> (entra)</small>}</span>
                <b className={v == null ? "" : v < 0 ? "neg" : ""}>{v == null ? "–" : coma(d.cap ? v * 2 : v)}</b>
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}

// Todos los jugadores de cada equipo en este partido, con sus puntos y su dueño en la liga.
function Todos({ j, m, onVer }) {
  const lado = eq => (m.jugadores?.[eq] || []).slice()
    .sort((a, b) => (b.jugado - a.jugado) || ((ptsDe(j, b.id) ?? -99) - (ptsDe(j, a.id) ?? -99)));
  const dueno = id => j.fichajes?.[id]?.dueno;
  return (
    <div className="todos">
      {[m.local, m.visitante].map(eq => (
        <div key={eq} className="lado">
          <span className="quien"><Escudo eq={eq} size={16} />{nombreEq(j, eq)}</span>
          {lado(eq).map(p => {
            const v = ptsDe(j, p.id);
            return (
              <button key={p.id} type="button" className={`mini-j ${p.jugado || p.vivo ? "" : "dim"}`} onClick={() => onVer(p.id)}>
                <PosTag pos={p.pos} />
                <span className="pn">{j.porId[p.id]?.n || p.nombre}{dueno(p.id) && <Miembro m={dueno(p.id)} />}</span>
                <b className={v == null ? "" : v < 0 ? "neg" : ""}>{v == null ? "–" : coma(v)}</b>
              </button>
            );
          })}
          {!lado(eq).length && <p className="note">Sin datos todavía.</p>}
        </div>
      ))}
    </div>
  );
}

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
        <div className="pj-tit"><b>Puntuación</b><span className={`pj-total ${v?.jugado ? (v.pts < 0 ? "neg" : "") : "nada"}`}>{v?.jugado ? coma(v.pts) : "–"}</span></div>
        {Object.entries(pesos).map(([k, w]) => {
          const x = v?.fuentes?.[k];
          return (
            <div key={k} className="pj-fila">
              <span>{FUENTES[k]} <small>({coma(w)} %)</small>{k === "sofascore" && v?.nota != null && <small className="nota"> nota {coma(v.nota)}</small>}</span>
              <b>{x != null ? coma(x) : <small>{!v?.jugado ? "–" : vivo && k !== "sofascore" ? "al acabar" : "pendiente"}</small>}</b>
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
