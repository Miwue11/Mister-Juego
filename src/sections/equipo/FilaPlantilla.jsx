// Una fila de jugador de tu plantilla: capitán, en venta, cedido, valor y cláusula.
import { Jugador, M } from "../../components/ui.jsx";
import { PapelTag } from "../../components/PapelTag.jsx";
import { displayName, formatMillions } from "../../lib/format.js";

// Fila de un jugador tuyo con sus marcas.
export function FilaPlantilla({ j, p, capitan, enVenta, papel, onClick }) {
  return (
    <Jugador p={p} onClick={onClick}
      sub={<>
        <PapelTag papel={papel} />
        {capitan && j.config.capitan && <span className="cap">C</span>}
        {enVenta && <span className="tag a">En venta</span>}
        {p.cedidoA && <span className="tag">Cedido a {displayName(p.cedidoA)}</span>}
        {p.cedidoPor && <span className="tag v">Cedido</span>}
      </>}
      right={<><M v={p.valor} /><span className="sub">Cl. {formatMillions(p.clausula)}</span></>} />
  );
}
