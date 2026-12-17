// Un partido del calendario: local, hora o resultado y visitante; se abre si ya empezó o tiene alineación.
import { Escudo } from "../../components/ui.jsx";
import { fecha, nombreEq } from "../../lib/partidos/partidos.js";

// Aviso de la alineación de Mister de un partido sin empezar (probable o confirmada), o nada.
const avisoOnce = (m, empezado) => !empezado && m.once ? (m.onceConfirmado ? "once confirmado" : "once probable") : null;

// Un partido del calendario: local, hora o resultado, visitante. Se abre si ya empezó o si tiene alineación.
export function FilaPartido({ j, m, etiqueta, conDia, onAbrir }) {
  const empezado = m.estado && m.estado !== "fixture";
  const once = avisoOnce(m, empezado);
  return (
    <button type="button" className="fila-partido" onClick={onAbrir} disabled={!onAbrir || (!empezado && !once)} aria-label={`${nombreEq(j, m.local)} contra ${nombreEq(j, m.visitante)}`}>
      <span className="eq l">{nombreEq(j, m.local)}<Escudo eq={m.local} size={20} /></span>
      <span className={`res ${empezado ? "jugado" : ""}`}>{empezado ? `${m.golesLocal ?? 0} – ${m.golesVisitante ?? 0}` : m.ts ? (conDia ? fecha(m.ts) : new Date(m.ts).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Madrid" })) : "–"}
        {etiqueta && <small className="tag a">{etiqueta}</small>}
        {once && <small className={`tag ${m.onceConfirmado ? "v" : ""}`}>{once}</small>}</span>
      <span className="eq"><Escudo eq={m.visitante} size={20} />{nombreEq(j, m.visitante)}</span>
    </button>
  );
}
