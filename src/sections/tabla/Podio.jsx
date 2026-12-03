// Podio de los tres primeros de la clasificación (2º · 1º · 3º), con su inicial, nombre y puntos.
import { Avatar } from "../../components/Avatar.jsx";
import { displayName } from "../../lib/format.js";

const ORDEN = [1, 0, 2]; // se pinta 2º, 1º, 3º

// Podio; tocar a uno abre su equipo.
export function Podio({ filas, onMiembro }) {
  if (filas.length < 3) return null;
  return (
    <div className="podio" aria-label="Podio">
      {ORDEN.map(i => {
        const f = filas[i];
        return (
          <button key={f.m} type="button" className={`podio-p p${i + 1}`} onClick={() => onMiembro(f.m)}>
            <Avatar m={f.m} />
            <b>{displayName(f.m)}</b>
            <small>{f.pts ?? f.total} pts</small>
            <span className="podio-base">{i + 1}</span>
          </button>
        );
      })}
    </div>
  );
}
