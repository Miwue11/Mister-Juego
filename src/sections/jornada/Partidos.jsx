// Partidos de la jornada, como en Mister: marcador, quién juega de cada uno de la liga («Mi liga»)
// y todos los jugadores de cada equipo («Todos»). Al tocar un jugador se ve de dónde salen sus puntos.
import { useState } from "react";
import { useJuego } from "../../state/JuegoProvider.jsx";
import { puntosDe, useJornadaVista } from "../../state/jornadaVista.js";
import { Card, Empty } from "../../components/Card.jsx";
import { Segmented } from "../../components/Segmented.jsx";
import { Escudo, Foto, Hoja, PosTag, Pts } from "../../components/ui.jsx";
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

// Partidos de la jornada elegida en la tira: si ya ha empezado, cada partido con sus jugadores y puntos;
// si aún no, el calendario por días (los partidos ya jugados se pueden abrir).
export function Partidos({ j, pts }) {
  const [ver, setVer] = useState(null);
  const n = j.actual?.numero;
  const partidos = j.actual?.partidos || [];
  const empezada = partidos.some(m => m.estado && m.estado !== "fixture" && m.jugadores);
  if (!partidos.length) return <Empty>{j.cargando ? "Cargando…" : "Aún no hay partidos de esta jornada."}</Empty>;
  return (
    <>
      {empezada
        ? partidos.map(m => <Partido key={m.id} j={j} m={m} tipo={tipoPartido(m, partidos)} pts={pts} onVer={setVer} />)
        : <Calendario j={j} n={n} partidos={partidos} cargado />}
      {ver && <PuntosJugador j={j} id={ver} onClose={() => setVer(null)} />}
    </>
  );
}

// En directo: empezado, sin acabar y de hoy (un aplazado o suspendido de hace semanas no cuenta).
export const enDirecto = p => p.estado && !"played fixture postponed suspended cancelled".split(" ").includes(p.estado) && p.ts > Date.now() - 5 * 36e5 && p.ts < Date.now() + 6e5;

// Tira de jornadas (J1…J38) para elegir cuál ver: la elegida resaltada, ✓ si ya se jugó, la fecha si está
// por jugar, punto rojo si hay algún partido en directo y borde amarillo si empieza con partidos adelantados.
const diaCorto = ts => new Date(ts).toLocaleDateString("es-ES", { weekday: "short", day: "numeric", timeZone: "Europe/Madrid" }).replace(",", "");
export function TiraJornadas({ cal, sel, onSel, actual }) {
  const nums = [...new Set([...Object.keys(cal || {}).map(Number), actual].filter(Boolean))].sort((a, b) => a - b);
  const ahora = Date.now();
  return (
    <div className="tira" role="tablist" aria-label="Jornadas" ref={el => {
      if (!el) return;
      const b = el.querySelector(".tj.on");
      if (b && el.dataset.sel !== String(sel)) { el.dataset.sel = String(sel); el.scrollLeft = b.offsetLeft - el.clientWidth / 2 + b.clientWidth / 2; }
    }}>
      {nums.map(n => {
        const ps = cal?.[n]?.partidos || [];
        const ts = ps.map(p => p.ts).filter(t => t > 0);
        const jugada = ps.length && ps.every(p => p.estado === "played" || !(p.ts > ahora - 30 * 864e5) && p.estado !== "fixture");
        const vivo = ps.some(enDirecto);
        const b = bloqueJornada(ps);
        const adl = b.adelantados.length > 0 && b.principal.some(p => p.ts > ahora);
        const sub = vivo ? "en juego" : jugada ? "✓" : ts.length ? diaCorto(Math.min(...ts)) : "";
        return (
          <button key={n} type="button" role="tab" aria-selected={n === sel} className={`tj ${n === sel ? "on" : ""} ${adl ? "adl" : ""} ${jugada ? "hecha" : ""}`}
            onClick={() => onSel(n)} title={adl ? `Jornada ${n}: empieza con partidos adelantados` : `Jornada ${n}`}>
            <b>{n}</b><small>{sub}{vivo && <i className="vivo-dot" aria-hidden="true" />}</small>
          </button>
        );
      })}
    </div>
  );
}

// Calendario de una jornada: partidos por día, con los adelantados y aplazados señalados.
function Calendario({ j, n, partidos, cargado }) {
  const [abierto, setAbierto] = useState(null);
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
          {ms.map(m => <FilaPartido key={m.id} j={j} m={m} onAbrir={() => setAbierto(m)} etiqueta={b.adelantados.includes(m) ? "adelantado" : b.aplazados.includes(m) ? "aplazado" : null} />)}
        </div>
      ))}
      {abierto && <HojaPartido n={n} partido={abierto} onClose={() => setAbierto(null)} />}
    </Card>
  );
}

function FilaPartido({ j, m, etiqueta, conDia, onAbrir }) {
  const empezado = m.estado && m.estado !== "fixture";
  return (
    <button type="button" className="fila-partido" onClick={onAbrir} disabled={!onAbrir || !empezado} aria-label={`${nombreEq(j, m.local)} contra ${nombreEq(j, m.visitante)}`}>
      <span className="eq l">{nombreEq(j, m.local)}<Escudo eq={m.local} size={20} /></span>
      <span className="res">{empezado ? `${m.golesLocal ?? 0} – ${m.golesVisitante ?? 0}` : m.ts ? (conDia ? fecha(m.ts) : new Date(m.ts).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Madrid" })) : "–"}
        {etiqueta && <small className="tag a">{etiqueta}</small>}</span>
      <span className="eq"><Escudo eq={m.visitante} size={20} />{nombreEq(j, m.visitante)}</span>
    </button>
  );
}

export function Partido({ j, m, tipo, pts, onVer, inicial = "liga" }) {
  const [vista, setVista] = useState(inicial);
  const empezado = m.estado !== "fixture";
  return (
    <Card>
      {tipo && <p className="note">{tipo === "adelantado" ? `Partido adelantado (${fecha(m.ts)}): la jornada empezó con él y el once quedó fijo desde entonces.` : `Partido aplazado${m.ts ? ` al ${fecha(m.ts)}` : " sin fecha"}: puntúa en esta jornada cuando se juegue; los premios se reparten entonces.`}</p>}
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
                <Pts v={v == null ? null : d.cap ? v * 2 : v} />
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
                <Pts v={v} />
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

// Un partido de cualquier jornada (jugada, en juego o del calendario) con lo mismo que la jornada en
// vigor: marcador, quién juega de la liga, todos los jugadores con sus puntos y el desglose de cada uno.
// Se abre desde el calendario y desde la gráfica de puntos de un jugador.
export function HojaPartido({ n, partido, jugador, eq, onClose }) {
  const j0 = useJuego();
  const j = useJornadaVista(j0, n);
  const pts = puntosDe(j);
  const [ver, setVer] = useState(null);
  const ps = j.actual?.partidos || [];
  const m = (partido && ps.find(x => x.id === partido.id))
    || (jugador && ps.find(x => Object.values(x.jugadores || {}).some(l => l.some(p => p.id === jugador))))
    || (eq && ps.find(x => x.local === eq || x.visitante === eq))
    || partido;
  return (
    <Hoja title={`Jornada ${n}`} onClose={onClose}>
      {j.cargando ? <p className="note">Cargando…</p>
        : !m ? <p className="note">No hay datos de este partido.</p>
        : <Partido j={j} m={m} pts={pts} onVer={setVer} inicial="todos" />}
      {ver && <PuntosJugador j={j} id={ver} onClose={() => setVer(null)} />}
    </Hoja>
  );
}
