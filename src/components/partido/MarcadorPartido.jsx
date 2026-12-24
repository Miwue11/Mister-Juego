// Marcador de un partido: escudos, nombres y resultado (o «vs»). Compacto cabe en una línea, para la lista
// de la jornada; el grande es el de la hoja de un partido.
import { Escudo } from "../ui.jsx";
import { estadoTexto, nombreEq } from "../../lib/partidos/partidos.js";

// Lado que pierde un partido terminado ("local" | "visitante"), para mostrarlo en gris; null si no.
function perdedor(m) {
  if (m.estado !== "played" || m.golesLocal == null || m.golesLocal === m.golesVisitante) return null;
  return m.golesLocal < m.golesVisitante ? "local" : "visitante";
}

export function MarcadorPartido({ j, m, compacto = false }) {
  const empezado = m.estado !== "fixture";
  const pierde = perdedor(m);
  const equipo = lado => <span className={`eq ${pierde === lado ? "pierde" : ""}`}><Escudo eq={m[lado]} size={compacto ? 28 : 48} /><b>{nombreEq(j, m[lado])}</b></span>;
  return (
    <div className={`marcador ${compacto ? "compacto" : ""}`}>
      {equipo("local")}
      <span className="res">
        <b>{empezado ? `${m.golesLocal ?? 0} – ${m.golesVisitante ?? 0}` : "vs"}</b>
        <small className={!empezado || m.estado === "played" ? "" : "vivo"}>{estadoTexto(m)}</small>
      </span>
      {equipo("visitante")}
      {!empezado && m.once && <span className={`res-once ${m.onceConfirmado ? "conf" : ""}`}>{m.onceConfirmado ? "Alineación confirmada" : "Alineación probable"}</span>}
    </div>
  );
}
