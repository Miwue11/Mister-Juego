// Tarjeta de un partido estilo Mister: marcador y, debajo, los jugadores de la liga (por miembro) o
// todos los de cada equipo, con sus puntos y lo que hicieron (goles, tarjetas…).
import { useState } from "react";
import { Card } from "../Card.jsx";
import { Segmented } from "../Segmented.jsx";
import { Escudo } from "../ui.jsx";
import { estadoTexto, fecha, nombreEq } from "../../lib/partidos/partidos.js";
import { OnceEquipos } from "./OnceEquipos.jsx";
import { MiLiga } from "./MiLiga.jsx";
import { Todos } from "./Todos.jsx";
import { PuntosJugador } from "./PuntosJugador.jsx";

// Marcador del partido y sus jugadores: Mi liga, Alineaciones (en el campo) o Todos.
// Antes de empezar, si Mister ya da la alineación probable o confirmada, se abre en Alineaciones.
// Tocar un jugador abre su hoja de puntos en este partido (provisional si está en juego) encima de la hoja actual.
export function Partido({ j, m, tipo, pts, inicial = "liga" }) {
  const [ver, setVer] = useState(null);
  const onVer = setVer;
  const empezado = m.estado !== "fixture";
  const pierde = perdedor(m);
  const [vista, setVista] = useState(!empezado && m.once ? "once" : inicial);
  return (
    <Card>
      {tipo && <p className="note">{tipo === "adelantado" ? `Adelantado, ${fecha(m.ts)}` : `Aplazado${m.ts ? `, ${fecha(m.ts)}` : ""}`}</p>}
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
      {ver != null && <PuntosJugador j={j} id={ver} onClose={() => setVer(null)} />}
    </Card>
  );
}

// Lado que pierde un partido terminado ("local" | "visitante"), para mostrarlo en gris; null si no.
function perdedor(m) {
  if (m.estado !== "played" || m.golesLocal == null || m.golesLocal === m.golesVisitante) return null;
  return m.golesLocal < m.golesVisitante ? "local" : "visitante";
}
