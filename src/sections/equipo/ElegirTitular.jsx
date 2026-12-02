// Hoja para llenar un hueco del once: tus jugadores de ese puesto que no son titulares.
import { Hoja, Jugador, M } from "../../components/ui.jsx";
import { POS } from "../../../shared/reglas.js";

// Jugadores libres de un puesto para llenar su hueco.
export function ElegirTitular({ pos, plantilla, titulares, onElegir, onClose }) {
  const libres = plantilla.filter(p => p.pos === pos && !titulares.includes(p.id) && !p.cedidoA);
  return (
    <Hoja title={`Elegir ${POS[pos]}`} onClose={onClose}>
      {libres.map(p => <Jugador key={p.id} p={p} right={<M v={p.valor} />} onClick={() => onElegir(p.id)} />)}
      {!libres.length && <p className="note">No tienes más {POS[pos]}. Busca en el mercado.</p>}
    </Hoja>
  );
}
