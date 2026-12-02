// Hoja para llenar un hueco del once: tus jugadores de ese puesto que no son titulares,
// primero los del banquillo y luego los de fuera.
import { Hoja, Jugador, M } from "../../components/ui.jsx";
import { POS } from "../../../shared/reglas.js";
import { PAPEL, opcionesCambio } from "./papeles.js";

// Jugadores libres de un puesto para llenar su hueco.
export function ElegirTitular({ pos, plantilla, rol, onElegir, onClose }) {
  const libres = opcionesCambio(plantilla, pos, null, rol).filter(o => o.rol !== "titular");
  return (
    <Hoja title={`Elegir ${POS[pos].toLowerCase()}`} onClose={onClose}>
      {libres.map(({ p, rol: r }) => (
        <Jugador key={p.id} p={p} sub={<span className={`tag ${PAPEL[r].cls}`}>{PAPEL[r].texto}</span>} right={<M v={p.valor} />} onClick={() => onElegir(p.id)} />
      ))}
      {!libres.length && <p className="note">No tienes más {POS[pos].toLowerCase()}s. Busca en el mercado.</p>}
    </Hoja>
  );
}
