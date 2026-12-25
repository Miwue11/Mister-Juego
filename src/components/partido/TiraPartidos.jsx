// Partidos de una jornada en una tira que se desliza; tocar uno abre ese partido en una hoja
// (marcador, quién juega de la liga y puntos de cada jugador). La usan Inicio y Equipo.
import { useState } from "react";
import { HojaPartido } from "./HojaPartido.jsx";
import { useAhora } from "../dinero.jsx";
import { Escudo } from "../ui.jsx";
import { enDirecto, nombreEq } from "../../lib/partidos/partidos.js";
import { horaPartido, ordenTira } from "../../lib/partidos/proxima.js";

export function TiraPartidos({ j, numero, partidos }) {
  const ahora = useAhora(30000);
  const [abierto, setAbierto] = useState(null);
  if (!numero || !partidos?.length) return null;
  return (
    <section className="prox" aria-label={`Jornada ${numero}`}>
      <div className="prox-tira">
        {ordenTira(partidos).map(m => <PartidoMini key={m.id} j={j} m={m} ahora={ahora} onClick={() => setAbierto(m)} />)}
      </div>
      {abierto && <HojaPartido n={numero} partido={abierto} onClose={() => setAbierto(null)} />}
    </section>
  );
}

// Un partido de la tira: escudo local, hora o marcador, escudo visitante.
function PartidoMini({ j, m, ahora, onClick }) {
  const empezado = m.estado && m.estado !== "fixture";
  const vivo = enDirecto(m);
  return (
    <button className={`prox-partido ${vivo ? "vivo" : ""}`} onClick={onClick} aria-label={`${nombreEq(j, m.local)} contra ${nombreEq(j, m.visitante)}`}>
      <Escudo eq={m.local} size={36} />
      <span className="prox-hora">
        {empezado ? <b className="mono">{m.golesLocal ?? 0} – {m.golesVisitante ?? 0}</b> : horaPartido(m.ts, ahora)}
        {vivo && <small>{m.minutoTexto || (m.minuto != null ? `${m.minuto}'` : "En juego")}</small>}
      </span>
      <Escudo eq={m.visitante} size={36} />
    </button>
  );
}
