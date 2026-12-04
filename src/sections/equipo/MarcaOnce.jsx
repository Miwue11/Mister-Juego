// Marca de la ficha según la alineación de Mister de su equipo: visto bueno si es titular (verde si
// confirmada, ámbar si probable) o una cruz si no sale en ella. Y la leyenda que las explica.
import { Icono } from "../../components/Iconos.jsx";

export function MarcaOnce({ o }) {
  if (!o) return null;
  const txt = `${o.titular ? "Titular" : "No sale de titular"} (${o.confirmada ? "confirmada" : "probable"})`;
  return <span className={`fc-once ${o.titular ? "si" : "no"} ${o.confirmada ? "conf" : "prob"}`} role="img" aria-label={txt} title={txt}><Icono n={o.titular ? "check" : "cruz"} /></span>;
}

export function LeyendaOnce() {
  return <p className="once-leyenda"><span className="fc-once si conf"><Icono n="check" /></span> titular confirmado <span className="fc-once si prob"><Icono n="check" /></span> probable <span className="fc-once no conf"><Icono n="cruz" /></span> no sale de titular</p>;
}
