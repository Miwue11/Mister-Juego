// Tira «Pendiente» bajo el marcador de Inicio: chips con lo que te toca hacer, cada uno lleva a su sitio.
import { pendientesDe } from "../../lib/inicio/pendientes.js";

export function Pendiente({ j, goTo }) {
  const lista = pendientesDe(j);
  if (!lista.length) return null;
  return (
    <nav className="pendiente" aria-label="Pendiente">
      <span className="pendiente-k">Pendiente</span>
      <div className="chips">
        {lista.map(p => <button key={p.clave} className={`chip-f ${p.aviso ? "aviso" : ""}`} onClick={() => goTo(p.tab, p.params)}>{p.texto}</button>)}
      </div>
    </nav>
  );
}
