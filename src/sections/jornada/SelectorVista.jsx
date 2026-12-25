// Selector único de lo que se ve en todos los partidos de la jornada: Mi liga, Alineaciones o Todos.
import { VISTAS } from "../../lib/partidos/vistaPartido.js";

export function SelectorVista({ value, onChange }) {
  return (
    <div className="filtro-fila vistas" role="group" aria-label="Qué ver en los partidos">
      {VISTAS.map(v => <button key={v.value} type="button" className={`chip-f ${value === v.value ? "on" : ""}`} aria-pressed={value === v.value} onClick={() => onChange(v.value)}>{v.label}</button>)}
    </div>
  );
}
