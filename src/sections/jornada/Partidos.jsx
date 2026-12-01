// Partidos de la jornada, como en Mister: marcador, quién juega de cada uno de la liga («Mi liga»)
// y todos los jugadores de cada equipo («Todos»). Al tocar un jugador se ve de dónde salen sus puntos.
import { useState } from "react";
import { Card, Empty } from "../../components/Card.jsx";
import { Segmented } from "../../components/Segmented.jsx";
import { Escudo, Foto, Hoja, PosTag } from "../../components/ui.jsx";
import { displayName } from "../../lib/format.js";
import { memberStyle } from "../../lib/members.js";
import { CORTO, FUENTES, bloqueJornada, pesoFuentes, tipoPartido } from "../../../shared/reglas.js";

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

const fecha = ts => new Date(ts).toLocaleString("es-ES", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Madrid" });
const diaDe = ts => new Date(ts).toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/Madrid" });

// Partidos de la jornada en juego y, con las flechas, el calendario de cualquier otra jornada.
export function Partidos({ j, pts }) {
  const [ver, setVer] = useState(null);
  const actual = j.actual?.numero;
  const [n, setN] = useState(actual);
  const cal = j.calendario?.jornadas || {};
  const numeros = Object.keys(cal).map(Number).filter(Boolean);
  const max = Math.max(38, ...numeros);
  const esActual = !n || n === actual;
  const partidos = esActual ? j.actual?.partidos || [] : cal[n]?.partidos || [];
  // Partidos de otras jornadas que se juegan estos días (adelantados o aplazados): puntúan en su jornada.
  const ahora = Date.now();
  const otros = esActual ? Object.entries(cal).filter(([k]) => +k !== actual).flatMap(([k, c]) => (c.partidos || [])
    .filter(m => m.ts && m.ts > ahora - 864e5 && m.ts < ahora + 7 * 864e5)
    .map(m => ({ ...m, jornada: +k, tipo: tipoPartido(m, c.partidos) })).filter(m => m.tipo)) : [];
  return (
    <>
      <div className="jnav">
        <button type="button" className="btn ghost" aria-label="Jornada anterior" disabled={(n || actual) <= 1} onClick={() => setN((n || actual) - 1)}>‹</button>
        <b>Jornada {n || actual}{esActual ? "" : <small> · calendario</small>}</b>
        <button type="button" className="btn ghost" aria-label="Jornada siguiente" disabled={(n || actual) >= max} onClick={() => setN((n || actual) + 1)}>›</button>
      </div>
      {!esActual && <button type="button" className="btn ghost volver" onClick={() => setN(actual)}>Volver a la jornada {actual}</button>}
      {otros.length > 0 && (
        <Card>
          <p className="note">Estos días también se juegan partidos de otras jornadas. Puntúan en su jornada, con el once que tengas cuando empiece el resto de esa jornada.</p>
          {otros.map(m => <FilaPartido key={m.id} j={j} m={m} conDia etiqueta={`J${m.jornada} · ${m.tipo}`} />)}
        </Card>
      )}
      {esActual ? (
        partidos.length ? partidos.map(m => <Partido key={m.id} j={j} m={m} tipo={tipoPartido(m, partidos)} pts={pts} onVer={setVer} />) : <Empty>Aún no hay partidos de esta jornada.</Empty>
      ) : <Calendario j={j} partidos={partidos} cargado={!!j.calendario} />}
      {ver && <PuntosJugador j={j} id={ver} onClose={() => setVer(null)} />}
    </>
  );
}

// Calendario de una jornada: partidos por día, con los adelantados y aplazados señalados.
function Calendario({ j, partidos, cargado }) {
  if (!cargado) return <Empty>El calendario se está cargando de Mister; aparece en unos minutos.</Empty>;
  if (!partidos.length) return <Empty>Sin partidos para esta jornada.</Empty>;
  const b = bloqueJornada(partidos);
  const dias = [];
  for (const m of partidos) {
    const d = m.ts ? diaDe(m.ts) : "Sin fecha";
    if (!dias.length || dias[dias.length - 1].d !== d) dias.push({ d, ms: [] });
    dias[dias.length - 1].ms.push(m);
  }
  return (
    <Card>
      {dias.map(({ d, ms }) => (
        <div key={d} className="cal-dia">
          <span className="quien">{d}</span>
          {ms.map(m => <FilaPartido key={m.id} j={j} m={m} etiqueta={b.adelantados.includes(m) ? "adelantado" : b.aplazados.includes(m) ? "aplazado" : null} />)}
        </div>
      ))}
    </Card>
  );
}

function FilaPartido({ j, m, etiqueta, conDia }) {
  const empezado = m.estado && m.estado !== "fixture";
  return (
    <div className="fila-partido">
      <span className="eq l">{nombreEq(j, m.local)}<Escudo eq={m.local} size={20} /></span>
      <span className="res">{empezado ? `${m.golesLocal ?? 0} – ${m.golesVisitante ?? 0}` : m.ts ? (conDia ? fecha(m.ts) : new Date(m.ts).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Madrid" })) : "–"}
        {etiqueta && <small className="tag a">{etiqueta}</small>}</span>
      <span className="eq"><Escudo eq={m.visitante} size={20} />{nombreEq(j, m.visitante)}</span>
    </div>
  );
}

function Partido({ j, m, tipo, pts, onVer }) {
  const [vista, setVista] = useState("liga");
  const empezado = m.estado !== "fixture";
  return (
    <Card>
      {tipo && <p className="note">{tipo === "adelantado" ? `Partido adelantado (${fecha(m.ts)}): puntúa en esta jornada con el once que tengas cuando empiece el resto.` : `Partido aplazado${m.ts ? ` al ${fecha(m.ts)}` : " sin fecha"}: puntúa en esta jornada cuando se juegue; los premios se reparten entonces.`}</p>}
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

// Todos los que juegan, como en Mister: cada equipo en su columna, debajo de su escudo, por puestos
// (PT, DF, MC, DL) y con sus goles, tarjetas y cambios.
const ORDEN_POS = { 1: 0, 2: 1, 3: 2, 4: 3 };
function Eventos({ ev = [] }) {
  const n = c => ev.filter(e => e.c === c).length;
  const goles = n("goal"), pen = n("penalty"), amarilla = n("yellow"), roja = n("red") + n("second_yellow") + n("double");
  const entra = n("sub_in"), sale = n("sub_out");
  if (!goles && !pen && !amarilla && !roja && !entra && !sale) return null;
  return (
    <span className="eventos" aria-label="Eventos">
      {goles + pen > 0 && <i className="ev gol" title={`${goles + pen} gol${goles + pen > 1 ? "es" : ""}`}>⚽{goles + pen > 1 ? `×${goles + pen}` : ""}</i>}
      {amarilla > 0 && !roja && <i className="ev amarilla" title="Amarilla" />}
      {roja > 0 && <i className="ev roja" title="Expulsado" />}
      {entra > 0 && <i className="ev entra" title="Entró desde el banquillo">▶</i>}
      {sale > 0 && <i className="ev sale" title="Fue cambiado">◀</i>}
    </span>
  );
}

function Todos({ j, m, onVer }) {
  const lado = eq => (m.jugadores?.[eq] || []).filter(p => p.jugado || p.vivo)
    .sort((a, b) => (ORDEN_POS[a.pos] ?? 9) - (ORDEN_POS[b.pos] ?? 9) || (ptsDe(j, b.id) ?? -99) - (ptsDe(j, a.id) ?? -99));
  const dueno = id => j.fichajes?.[id]?.dueno;
  const empezado = m.estado !== "fixture";
  if (!empezado) return <p className="note">Los jugadores salen cuando empiece el partido.</p>;
  return (
    <div className="todos">
      {[m.local, m.visitante].map(eq => (
        <div key={eq} className="lado">
          {lado(eq).map(p => {
            const v = ptsDe(j, p.id);
            const d = dueno(p.id);
            return (
              <button key={p.id} type="button" className="mini-j col" onClick={() => onVer(p.id)} style={d ? memberStyle(d) : undefined}>
                <PosTag pos={p.pos} />
                <span className="pn"><span className="nom">{d && <span className="dueno" title={`De ${displayName(d)}`} />}{p.nombre || j.porId[p.id]?.n}</span><Eventos ev={p.eventos} /></span>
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
