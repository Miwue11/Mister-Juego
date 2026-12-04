// Tarjeta de un partido estilo Mister: marcador y, debajo, los jugadores de la liga (por miembro) o
// todos los de cada equipo, con sus puntos y lo que hicieron (goles, tarjetas…).
import { Icono } from "../../components/Iconos.jsx";
import { useState } from "react";
import { Card } from "../../components/Card.jsx";
import { Segmented } from "../../components/Segmented.jsx";
import { Escudo, PosTag, Pts } from "../../components/ui.jsx";
import { displayName, nombreCorto } from "../../lib/format.js";
import { memberStyle } from "../../lib/members.js";
import { nombreEq, estadoTexto, ptsDe, fecha, ORDEN_POS } from "./partidos-utils.js";
import { OnceEquipos } from "./OnceEquipos.jsx";

// Marcador del partido y sus jugadores: Mi liga, Alineaciones (en el campo) o Todos.
// Antes de empezar, si Mister ya da la alineación probable o confirmada, se abre en Alineaciones.
export function Partido({ j, m, tipo, pts, onVer, inicial = "liga" }) {
  const empezado = m.estado !== "fixture";
  const pierde = perdedor(m);
  const [vista, setVista] = useState(!empezado && m.once ? "once" : inicial);
  return (
    <Card>
      {tipo && <p className="note">{tipo === "adelantado" ? `Partido adelantado (${fecha(m.ts)}): la jornada empezó con él y el once quedó fijo desde entonces.` : `Partido aplazado${m.ts ? ` al ${fecha(m.ts)}` : " sin fecha"}: puntúa en esta jornada cuando se juegue; los premios se reparten entonces.`}</p>}
      <div className="marcador">
        <span className={`eq ${pierde === "local" ? "pierde" : ""}`}><Escudo eq={m.local} size={48} /><b>{nombreEq(j, m.local)}</b></span>
        <span className="res">
          <b>{empezado ? `${m.golesLocal ?? 0} – ${m.golesVisitante ?? 0}` : "vs"}</b>
          <small className={!empezado || m.estado === "played" ? "" : "vivo"}>{estadoTexto(m)}</small>
          {!empezado && m.once && <span className={`res-once ${m.onceConfirmado ? "conf" : ""}`}>{m.onceConfirmado ? "Alineación confirmada" : "Alineación probable"}</span>}
        </span>
        <span className={`eq ${pierde === "visitante" ? "pierde" : ""}`}><Escudo eq={m.visitante} size={48} /><b>{nombreEq(j, m.visitante)}</b></span>
      </div>
      <Segmented className="seg3" options={[{ value: "liga", label: "Mi liga" }, { value: "once", label: "Alineaciones" }, { value: "todos", label: "Todos" }]} value={vista} onChange={setVista} />
      {vista === "liga" ? <MiLiga j={j} m={m} pts={pts} onVer={onVer} /> : vista === "once" ? <OnceEquipos j={j} m={m} onVer={onVer} /> : <Todos j={j} m={m} onVer={onVer} />}
    </Card>
  );
}

// Lado que pierde un partido terminado ("local" | "visitante"), para mostrarlo en gris; null si no.
function perdedor(m) {
  if (m.estado !== "played" || m.golesLocal == null || m.golesLocal === m.golesVisitante) return null;
  return m.golesLocal < m.golesVisitante ? "local" : "visitante";
}

// Quién juega de cada miembro en este partido (sus titulares, o el suplente que entra por uno).
export function MiLiga({ j, m, pts, onVer }) {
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
                <span className="pn">{nombreCorto(p.n) || d.quien}{d.cap && <span className="cap">C</span>}{d.quien !== d.id && <small> (entra)</small>}</span>
                <Pts v={v == null ? null : d.cap ? v * 2 : v} />
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}

// Iconos de lo que hizo un jugador: un balón por gol y una portería por penalti (en verde; en rojo si es en propia puerta o penalti fallado), asistencias, tarjetas y cambios.
export function Eventos({ ev = [] }) {
  const n = c => ev.filter(e => e.c === c).length;
  const goles = n("goal"), pen = n("penalty"), asis = n("assist"), pp = n("own_goal"), penFallo = n("penalty_failed") + n("missed_penalty"), amarilla = n("yellow"), roja = n("red") + n("second_yellow") + n("double");
  const entra = n("sub_in"), sale = n("sub_out");
  if (!goles && !pen && !asis && !pp && !penFallo && !amarilla && !roja && !entra && !sale) return null;
  return (
    <span className="eventos" aria-label="Eventos">
      {Array.from({ length: goles }, (_, k) => <i key={`g${k}`} className="ev gol" title="Gol" role="img" aria-label="Gol"><Icono n="balon" /></i>)}
      {Array.from({ length: pen }, (_, k) => <i key={`p${k}`} className="ev gol pen" title="Gol de penalti" role="img" aria-label="Gol de penalti"><Icono n="porteria" /></i>)}
      {Array.from({ length: pp }, (_, k) => <i key={`pp${k}`} className="ev malo" title="Gol en propia puerta" role="img" aria-label="Gol en propia puerta"><Icono n="balon" /></i>)}
      {Array.from({ length: penFallo }, (_, k) => <i key={`pf${k}`} className="ev malo" title="Penalti fallado" role="img" aria-label="Penalti fallado"><Icono n="porteria" /></i>)}
      {Array.from({ length: asis }, (_, k) => <i key={`a${k}`} className="ev asis" title="Asistencia" role="img" aria-label="Asistencia"><Icono n="pase" /></i>)}
      {amarilla > 0 && !roja && <i className="ev amarilla" title="Amarilla" />}
      {roja > 0 && <i className="ev roja" title="Expulsado" />}
      {entra > 0 && <i className="ev entra" title="Entró desde el banquillo">▶</i>}
      {sale > 0 && <i className="ev sale" title="Fue cambiado">◀</i>}
    </span>
  );
}

// Minuto en que entró un jugador desde el banquillo, o null si fue titular.
const entroEn = p => p.eventos?.find(e => e.c === "sub_in")?.m ?? null;

// Jugadores de un equipo: el once inicial por puestos (PT, DF, MC, DL) y, aparte, los que entraron
// desde el banquillo en el orden en que salieron al campo.
function jugadoresDe(j, m, eq) {
  const todos = (m.jugadores?.[eq] || []).filter(p => p.jugado || p.vivo);
  const once = todos.filter(p => entroEn(p) == null)
    .sort((a, b) => (ORDEN_POS[a.pos] ?? 9) - (ORDEN_POS[b.pos] ?? 9) || (ptsDe(j, b.id) ?? -99) - (ptsDe(j, a.id) ?? -99));
  const suplentes = todos.filter(p => entroEn(p) != null).sort((a, b) => entroEn(a) - entroEn(b));
  return { once, suplentes };
}

// Un jugador del partido: puesto, nombre corto (con el punto del dueño si es de la liga), eventos y puntos.
function FilaJugador({ j, p, onVer }) {
  const d = j.fichajes?.[p.id]?.dueno;
  return (
    <button type="button" className="mini-j col" onClick={() => onVer(p.id)} style={d ? memberStyle(d) : undefined}>
      <PosTag pos={p.pos} />
      <span className="pn"><span className="nom">{d && <span className="dueno" title={`De ${displayName(d)}`} />}{nombreCorto(p.nombre || j.porId[p.id]?.n)}</span><Eventos ev={p.eventos} /></span>
      <Pts v={ptsDe(j, p.id)} />
    </button>
  );
}

// Todos los que juegan, como en Mister: cada equipo en su columna, debajo de su escudo; primero el once
// inicial por puestos y abajo, aparte, los suplentes que entraron. Con sus goles, tarjetas y cambios.
export function Todos({ j, m, onVer }) {
  if (m.estado === "fixture") return <p className="note">Aún no ha empezado</p>;
  return (
    <div className="todos">
      {[m.local, m.visitante].map(eq => {
        const { once, suplentes } = jugadoresDe(j, m, eq);
        const fila = p => <FilaJugador key={p.id} j={j} p={p} onVer={onVer} />;
        return (
          <div key={eq} className="lado">
            {once.map(fila)}
            {suplentes.length > 0 && <span className="lado-sup">Suplentes</span>}
            {suplentes.map(fila)}
            {!once.length && !suplentes.length && <p className="note">Sin datos todavía.</p>}
          </div>
        );
      })}
    </div>
  );
}
