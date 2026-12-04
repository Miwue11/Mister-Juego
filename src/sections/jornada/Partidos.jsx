// Pestaña «Partidos» de una jornada: los partidos con los jugadores de cada uno si ya empezó, o el
// calendario por días si aún no (cada partido se abre en una hoja).
import { useState } from "react";
import { Card, Empty } from "../../components/Card.jsx";
import { Escudo } from "../../components/ui.jsx";
import { bloqueJornada, tipoPartido } from "../../../shared/reglas.js";
import { nombreEq, fecha, diaDe } from "../../lib/partidos/partidos.js";
import { Partido } from "../../components/partido/Partido.jsx";
import { PuntosJugador } from "../../components/partido/PuntosJugador.jsx";
import { HojaPartido } from "../../components/partido/HojaPartido.jsx";

// Partidos de la jornada elegida en la tira: si ya ha empezado, cada partido con sus jugadores y puntos;
// si aún no, el calendario por días (se abren los jugados y los que ya tienen alineación de Mister).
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

// Calendario de una jornada: partidos por día, con los adelantados y aplazados señalados.
export function Calendario({ j, n, partidos, cargado }) {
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

// Aviso de la alineación de Mister de un partido sin empezar (probable o confirmada), o nada.
const avisoOnce = (m, empezado) => !empezado && m.once ? (m.onceConfirmado ? "once confirmado" : "once probable") : null;

// Un partido del calendario: local, hora o resultado, visitante. Se abre si ya empezó o si tiene alineación.
export function FilaPartido({ j, m, etiqueta, conDia, onAbrir }) {
  const empezado = m.estado && m.estado !== "fixture";
  const once = avisoOnce(m, empezado);
  return (
    <button type="button" className="fila-partido" onClick={onAbrir} disabled={!onAbrir || (!empezado && !once)} aria-label={`${nombreEq(j, m.local)} contra ${nombreEq(j, m.visitante)}`}>
      <span className="eq l">{nombreEq(j, m.local)}<Escudo eq={m.local} size={20} /></span>
      <span className="res">{empezado ? `${m.golesLocal ?? 0} – ${m.golesVisitante ?? 0}` : m.ts ? (conDia ? fecha(m.ts) : new Date(m.ts).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Madrid" })) : "–"}
        {etiqueta && <small className="tag a">{etiqueta}</small>}
        {once && <small className={`tag ${m.onceConfirmado ? "v" : ""}`}>{once}</small>}</span>
      <span className="eq"><Escudo eq={m.visitante} size={20} />{nombreEq(j, m.visitante)}</span>
    </button>
  );
}
