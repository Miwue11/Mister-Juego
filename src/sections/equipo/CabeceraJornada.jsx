// Cabecera de Equipo: una pestaña por jornada (con cuándo empieza o si está en juego) y sus partidos.
import { TiraPartidos } from "../../components/partido/TiraPartidos.jsx";
import { useAhora } from "../../components/dinero.jsx";
import { estadoJornada } from "../../lib/partidos/proxima.js";

export function CabeceraJornada({ j, pestanas, sel, onElegir }) {
  const ahora = useAhora(30000);
  if (!sel) return null;
  return (
    <>
      <div className="pest-jornada" role="tablist" aria-label="Jornada">
        {pestanas.map(p => (
          <button key={p.numero} type="button" role="tab" aria-selected={p.numero === sel.numero} onClick={() => onElegir(p.numero)}>
            <small>Jornada {p.numero}</small><b>{estadoJornada(p.partidos, ahora).texto}</b>
          </button>
        ))}
      </div>
      <TiraPartidos key={sel.numero} j={j} numero={sel.numero} partidos={sel.partidos} />
    </>
  );
}
