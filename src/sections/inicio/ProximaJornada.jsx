// Lo primero del inicio: la jornada que se juega (cuánto falta o si está en directo) y sus partidos en
// una tira que se desliza; el título lleva a la sección Jornada con el resto de jornadas.
import { useAhora } from "../../components/dinero.jsx";
import { Escudo } from "../../components/ui.jsx";
import { enDirecto, nombreEq } from "../jornada/partidos-utils.js";
import { estadoJornada, horaPartido, ordenTira } from "./proxima.js";

const FLECHA = <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>;

// Bloque «Jornada N · Empieza en 5h 22m →» con la tira de partidos.
export function ProximaJornada({ j, goTo }) {
  const ahora = useAhora(30000);
  const partidos = j.actual?.partidos || [];
  if (!j.actual?.numero || !partidos.length) return null;
  const estado = estadoJornada(partidos, ahora);
  return (
    <section className="prox" aria-label={`Jornada ${j.actual.numero}`}>
      <small className="prox-num">Jornada {j.actual.numero}</small>
      <button className={`prox-titulo ${estado.tipo}`} onClick={() => goTo("jornada", { n: j.actual.numero })}>
        {estado.tipo === "directo" && <span className="prox-vivo" aria-hidden="true" />}{estado.texto}{FLECHA}
      </button>
      <div className="prox-tira">
        {ordenTira(partidos).map(m => <PartidoMini key={m.id} j={j} m={m} ahora={ahora} onClick={() => goTo("jornada", { n: j.actual.numero })} />)}
      </div>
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
