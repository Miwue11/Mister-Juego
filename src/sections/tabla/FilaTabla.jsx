// Una fila de la clasificación, como en Mister: puesto (medalla en el podio), avatar, nombre en una sola línea, debajo
// sus datos (puntos que le faltan para el primero…) y los suyos en una placa de marcador. Tu fila lleva «Tú» y el último, «Farolillo rojo».
import { displayName } from "../../lib/format.js";
import { Avatar } from "../../components/Avatar.jsx";
import { Distancia } from "./Distancia.jsx";

// A partir de estas letras el nombre va en pequeño para que quepa en una línea.
const NOMBRE_LARGO = 12;
// Clase del puesto: medalla para los tres primeros.
const clasePuesto = puesto => (puesto >= 1 && puesto <= 3 ? `tabla-puesto m${puesto}` : "tabla-puesto");

export function FilaTabla({ puesto, m, me, sub, pts, extra, distancia, ultimo, onClick }) {
  const conDatos = m === me || distancia != null || ultimo || sub;
  // Fila tocable de un miembro.
  return (
    <button type="button" className={`tabla-fila ${m === me ? "me" : ""}`} onClick={onClick}>
      <span className={clasePuesto(puesto)}>{puesto}</span>
      <Avatar m={m} />
      <span className="tabla-nm">
        <b className={displayName(m).length > NOMBRE_LARGO ? "largo" : ""}>{displayName(m)}</b>
        {conDatos && <small>{m === me && <span className="tabla-tu">Tú</span>}{distancia != null && <Distancia puntos={distancia} />}{ultimo && <span className="tabla-ultimo">Farolillo rojo</span>}{sub && <span>{sub}</span>}</small>}
      </span>
      <span className="tabla-pts"><b>{pts ?? "–"}<small> pts</small></b>{extra != null && <small className={extra < 0 ? "bad" : ""}>{extra > 0 ? "+" : ""}{extra}</small>}</span>
    </button>
  );
}
