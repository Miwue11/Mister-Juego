// Leyenda de las marcas de titular (ver MarcaOnce).
import { Icono } from "../../components/Iconos.jsx";

export function LeyendaOnce() {
  return <p className="once-leyenda"><span className="fc-once si conf"><Icono n="check" /></span> titular confirmado <span className="fc-once si prob"><Icono n="check" /></span> probable <span className="fc-once no conf"><Icono n="cruz" /></span> no sale de titular</p>;
}
