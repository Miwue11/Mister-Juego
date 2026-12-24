// Alineación sobre el campo, como en Mister: delanteros arriba, portero abajo.
// Un hueco vacío se toca para elegir jugador; un jugador se toca para gestionarlo.
import { Foto, Semaforo } from "./ui.jsx";
import { PlacaCampo } from "./PlacaCampo.jsx";
import { formatMillions } from "../lib/format.js";
import { parseFormacion, POS } from "../../shared/reglas.js";

const corto = n => { const p = String(n || "").trim().split(/\s+/); return p.length > 1 ? p.slice(1).join(" ") : p[0]; };

// Campo con la formación: cada titular en su línea y huecos para llenar.
// marca(p): marca pequeña opcional en la ficha (p. ej. que no sale de titular en su equipo real).
// Del estado de cada jugador solo se avisa si hay algo que mirar.
export function Campo({ formacion, titulares, porId, capitan, conCapitan, onHueco, onJugador, dato, soloVer, marca }) {
  const need = parseFormacion(formacion);
  return (
    <div className="campo" role="group" aria-label={`Alineación ${formacion}`}>
      <div className="campo-lineas" aria-hidden="true"><i className="medio" /><i className="area-a" /><i className="area-b" /><i className="circulo" /></div>
      {[4, 3, 2, 1].map(pos => {
        const ids = titulares.filter(id => porId[id]?.pos === pos);
        const huecos = Math.max(0, need[pos] - ids.length);
        return (
          <div key={pos} className="campo-fila">
            {ids.map(id => {
              const p = porId[id];
              return (
                <button key={id} type="button" className={"ficha-c"} onClick={() => onJugador(id)}>
                  <span className="fc-foto"><Foto p={p} /><Semaforo p={p} soloAviso />{conCapitan && capitan === id && <span className="cap">C</span>}{marca?.(p)}</span>
                  <PlacaCampo nombre={corto(p.n)} dato={dato ? dato(p) : formatMillions(p.valor)} />
                </button>
              );
            })}
            {Array.from({ length: huecos }, (_, i) => (
              <button key={"h" + i} type="button" className={"ficha-c vacio"} onClick={() => onHueco(pos)} disabled={soloVer} aria-label={soloVer ? `${POS[pos]} vacío` : `Elegir ${POS[pos]}`}>
                <span className="fc-foto">+</span>
                <PlacaCampo nombre={POS[pos]} dato="−4" />
              </button>
            ))}
          </div>
        );
      })}
    </div>
  );
}
