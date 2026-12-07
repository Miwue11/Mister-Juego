// Marca de la ficha según la alineación de Mister de su equipo: visto bueno si es titular (verde si
// confirmada, ámbar si probable) o una cruz si no sale en ella.
import { Icono } from "../../components/Iconos.jsx";

export function MarcaOnce({ o }) {
  if (!o) return null;
  const txt = `${o.titular ? "Titular" : "No sale de titular"} (${o.confirmada ? "confirmada" : "probable"})`;
  return <span className={`fc-once ${o.titular ? "si" : "no"} ${o.confirmada ? "conf" : "prob"}`} role="img" aria-label={txt} title={txt}><Icono n={o.titular ? "check" : "cruz"} /></span>;
}
