import { useState } from "react";
import { Card, Empty } from "../components/Card.jsx";
import { Segmented } from "../components/Segmented.jsx";
import { Hoja, Jugador, Miembro, Pts } from "../components/ui.jsx";
import { useAccion } from "../hooks/useAccion.js";
import { displayName, formatMillions, formatWhen } from "../lib/format.js";
import { memberStyle } from "../lib/members.js";
import { useJuego } from "../state/JuegoProvider.jsx";
import { puntosDe, useJornadaVista } from "../state/jornadaVista.js";
import { Partidos } from "./jornada/Partidos.jsx";
import { PuntosJugador } from "./jornada/PuntosJugador.jsx";
import { TiraJornadas } from "./jornada/TiraJornadas.jsx";
import { enDirecto } from "./jornada/partidos-utils.js";
import { bloqueJornada, estadoEquipos, primerPartido, premiosJornada, puntuar, yaEmpezado } from "../../shared/reglas.js";

const usePuntos = puntosDe;
const esAdelantada = (ps = []) => bloqueJornada(ps).adelantados.length > 0 && !(primerPartido(bloqueJornada(ps).principal) <= Date.now());

// Jornada «en vigor» al entrar: la que tiene partidos en directo; si no, la que empieza antes de las que
// están por jugar (adelantadas incluidas); si no, la que da Mister.
function jornadaPorDefecto(j0) {
  const cand = [j0.actual, ...(j0.enCurso || [])].filter(x => x?.numero);
  const ahora = Date.now();
  const vivo = cand.find(x => (x.partidos || []).some(enDirecto));
  if (vivo) return vivo.numero;
  const prox = cand.map(x => ({ n: x.numero, t: Math.min(...(x.partidos || []).map(p => p.ts).filter(t => t > ahora)) })).filter(x => Number.isFinite(x.t)).sort((a, b) => a.t - b.t)[0];
  return prox?.n ?? j0.actual?.numero;
}

export function Jornada() {
  const j0 = useJuego();
  const [vista, setVista] = useState("partidos");
  const [sel, setSel] = useState(null);
  const n = sel ?? jornadaPorDefecto(j0);
  const j = useJornadaVista(j0, n);
  const pts = usePuntos(j);
  const ptsActual = usePuntos(j0);
  return (
    <>
      <TiraJornadas cal={j0.calendario?.jornadas} sel={n} onSel={setSel} actual={j0.actual?.numero} />
      <Segmented className="seg3" options={[{ value: "jornada", label: "Clasificación" }, { value: "partidos", label: "Partidos" }, { value: "general", label: "General" }]} value={vista} onChange={setVista} />
      {vista === "jornada" ? <DeJornada j={j} pts={pts} /> : vista === "partidos" ? <Partidos key={n} j={j} pts={pts} /> : <General j={j0} pts={ptsActual} />}
    </>
  );
}

// Evento de calendario con la hora de cierre del once y avisos 1 día y 2 h antes.
function icsJornada(n, inicio, liga = "La Liguilla") {
  const f = t => new Date(t).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const txt = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//La Liguilla//ES", "BEGIN:VEVENT",
    `UID:cantal-${n}-${inicio}@cantal`, `DTSTAMP:${f(Date.now())}`, `DTSTART:${f(inicio)}`, `DTEND:${f(inicio + 36e5)}`,
    `SUMMARY:${liga}: empieza la jornada ${n}`, "DESCRIPTION:Revisa tu once antes del primer partido.",
    "BEGIN:VALARM", "TRIGGER:-P1D", "ACTION:DISPLAY", "DESCRIPTION:Mañana empieza la jornada", "END:VALARM",
    "BEGIN:VALARM", "TRIGGER:-PT2H", "ACTION:DISPLAY", "DESCRIPTION:En 2 h se cierra tu once", "END:VALARM",
    "END:VEVENT", "END:VCALENDAR"
  ].join("\r\n");
  return "data:text/calendar;charset=utf-8," + encodeURIComponent(txt);
}

function DeJornada({ j, pts }) {
  const [abierto, setAbierto] = useState(null);
  const [cambio, setCambio] = useState(false);
  const n = j.actual?.numero;
  if (!n) return <Empty>Sin jornada.</Empty>;
  if (n < (j.configRaw?.desdeJornada || 0)) return <Empty>El juego puntúa desde la jornada {j.configRaw.desdeJornada}.</Empty>;
  const inicio = primerPartido(j.actual.partidos || []);
  if (!pts) return (
    <>
      <Empty>Empieza {formatWhen(inicio)}. {esAdelantada(j.actual.partidos) ? `Empieza con partidos adelantados: el once que tengas al empezar el primero queda fijo para toda la jornada ${j.actual.numero}, también para los partidos que se juegan después.` : "Las alineaciones se fijan con el primer partido."}</Empty>
      {Number.isFinite(inicio) && <div className="btns center"><a className="btn ghost" href={icsJornada(n, inicio, j.liga?.nombre)} download={`jornada-${n}.ics`}>📅 Añadir al calendario</a></div>}
    </>
  );
  const jj = j.jornadaJuego;
  const premios = jj.cerrada && jj.premios ? jj.premios : premiosJornada(Object.fromEntries(Object.entries(pts).map(([m, r]) => [m, r.total])), Object.fromEntries(Object.entries(pts).map(([m, r]) => [m, r.ideal])), Object.fromEntries(Object.entries(pts).map(([m, r]) => [m, r.al.valor || 0])), j.config);
  const orden = Object.keys(pts).sort((a, b) => (premios[a]?.puesto || 9) - (premios[b]?.puesto || 9));
  const puedeCambiar = j.me && pts[j.me] && !jj.cerrada && !pts[j.me].cero && (j.miEquipo?.saldo || 0) >= 0 && (j.miEquipo?.cambiosUsados || 0) < j.config.comodines;
  return (
    <>
      <Card>
        {orden.map(m => (
          <div key={m}>
            <button type="button" className={`rank jrow ${m === j.me ? "me" : ""}`} style={memberStyle(m)} onClick={() => setAbierto(abierto === m ? null : m)}>
              <span className="t-rank">{premios[m]?.puesto}</span>
              <span className="nm">{displayName(m)}{pts[m].cero && m === j.me && <span className="tag"> Saldo negativo</span>}</span>
              <span className="sub">{jj.cerrada ? "" : "≈ "}{formatMillions(premios[m]?.total)}</span>
              <span className="big">{pts[m].total}</span>
            </button>
            {abierto === m && <Detalle j={j} r={pts[m]} />}
          </div>
        ))}
      </Card>
      {puedeCambiar && <div className="btns"><button className="btn ghost" onClick={() => setCambio(true)}>Usar comodín (1 por temporada)</button></div>}
      {cambio && <HojaCambio j={j} al={pts[j.me].al} onClose={() => setCambio(false)} />}
    </>
  );
}

const SIGLA = { mister: "Mis", marca: "MAR", as: "AS", md: "MD", sofascore: "SOF" };
// De dónde salen los puntos de este jugador en la mezcla de la liga.
function Fuentes({ f, prov }) {
  const e = Object.entries(f);
  if (!e.length) return <small className="fuentes">esperando notas</small>;
  return <small className="fuentes">{e.map(([k, v]) => `${SIGLA[k]} ${String(v).replace(".", ",")}`).join(" · ")}{prov ? " · faltan" : ""}</small>;
}

function Detalle({ j, r }) {
  const [ver, setVer] = useState(null);
  return (
    <div className="stack" style={{ padding: "0 0 10px 32px" }}>
      {ver && <PuntosJugador j={j} id={ver} onClose={() => setVer(null)} />}
      {r.detalle.map(d => {
        const p = { ...j.porId[d.quien], id: d.quien };
        const vp = j.puntosEnVivo[d.quien];
        return <Jugador key={d.id} p={p} onClick={() => setVer(d.quien)}
          sub={<>{d.cap && <span className="cap">C</span>}{d.quien !== d.id && <span className="tag v">Entra por {j.porId[d.id]?.n}</span>}{vp?.empezado && !vp?.acabado && <span className="tag a">En juego</span>}</>}
          right={<span className="pts-mezcla"><Pts v={vp?.empezado || d.pts ? d.pts : null} className="big" />{vp?.fuentes && <Fuentes f={vp.fuentes} prov={vp.provisional} />}</span>} />;
      })}
      {!r.detalle.length && <p className="note">Sin titulares</p>}
    </div>
  );
}

export function HojaCambio({ j, al, onClose }) {
  const run = useAccion();
  const [sale, setSale] = useState(null);
  const vp = j.puntosEnVivo;
  const est = estadoEquipos(j.actual?.partidos);
  const libre = id => !yaEmpezado(id, vp, est, al.equipos?.[id] ?? j.porId[id]?.eq);
  const candidatos = sale ? al.plantilla.filter(id => !al.titulares.includes(id) && al.posiciones[id] === al.posiciones[sale] && libre(id)) : [];
  return (
    <Hoja title={sale ? "¿Quién entra?" : "¿Quién sale?"} onClose={onClose}>
      {!sale ? al.titulares.filter(libre).map(id => <Jugador key={id} p={{ ...j.porId[id], id }} onClick={() => setSale(id)} />)
        : candidatos.map(id => <Jugador key={id} p={{ ...j.porId[id], id }} onClick={() => run(() => j.acc.cambioEnDirecto(j.me, j.actual.numero, sale, id, vp, j.config.comodines), "Comodín usado", onClose)} />)}
      {sale && !candidatos.length && <p className="note">No hay nadie de su puesto sin jugar.</p>}
      {!sale && !al.titulares.some(libre) && <p className="note">Todos tus titulares ya han jugado o están jugando.</p>}
    </Hoja>
  );
}

function General({ j, pts }) {
  const vivo = pts && !j.jornadaJuego?.cerrada;
  const filas = Object.entries(j.equipos).filter(([, e]) => e.inicio)
    .map(([m, e]) => ({ m, total: (e.total || 0) + (vivo ? pts[m]?.total || 0 : 0), valor: j.valorPlantilla(m) }))
    .sort((a, b) => b.total - a.total || b.valor - a.valor);
  if (!filas.length) return <Empty>Aún no hay equipos.</Empty>;
  return (
    <Card>
      {filas.map((f, i) => (
        <div key={f.m} className={`rank ${f.m === j.me ? "me" : ""}`} style={memberStyle(f.m)}>
          <span className="t-rank">{i + 1}</span>
          <span className="nm"><Miembro m={f.m} /></span>
          <span className="sub">{formatMillions(f.valor)}</span>
          <span className="big">{f.total}</span>
        </div>
      ))}
      {vivo && <p className="note">Incluye la jornada en directo.</p>}
    </Card>
  );
}
