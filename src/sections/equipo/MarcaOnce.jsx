// Marca de la ficha según la alineación de Mister de su equipo: una cruz si no sale de titular (confirmado o
// probable). Si sale de titular no lleva nada: solo se señala lo que hay que mirar.
import { Icono } from "../../components/Iconos.jsx";

export function MarcaOnce({ o }) {
  if (!o || o.titular) return null;
  const txt = `No sale de titular (${o.confirmada ? "confirmada" : "probable"})`;
  return <span className="fc-once" role="img" aria-label={txt} title={txt}><Icono n="cruz" /></span>;
}
