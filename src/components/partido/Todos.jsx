// Pestaña «Todos» de un partido: cada equipo en su columna, el once por puestos y los suplentes aparte.
import { PosTag, Pts } from "../ui.jsx";
import { displayName, nombreCorto } from "../../lib/format.js";
import { memberStyle } from "../../lib/members.js";
import { ORDEN_POS, ptsDe } from "../../lib/partidos/partidos.js";
import { Eventos } from "./Eventos.jsx";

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
