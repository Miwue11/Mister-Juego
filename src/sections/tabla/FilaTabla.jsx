// Una fila de la clasificación, como en Mister: puesto (medalla en el podio), avatar, nombre, una línea de
// datos y los puntos en una placa de marcador. Tu fila lleva «Tú» y el último, «Farolillo rojo».
import { displayName } from "../../lib/format.js";
import { Avatar } from "../../components/Avatar.jsx";

// Fila tocable de un miembro.
// Clase del puesto: medalla para los tres primeros.
const clasePuesto = puesto => (puesto >= 1 && puesto <= 3 ? `tabla-puesto m${puesto}` : "tabla-puesto");

export function FilaTabla({ puesto, m, me, sub, pts, extra, ultimo, onClick }) {
  return (
    <button type="button" className={`tabla-fila ${m === me ? "me" : ""}`} onClick={onClick}>
      <span className={clasePuesto(puesto)}>{puesto}</span>
      <Avatar m={m} />
      <span className="tabla-nm"><b>{displayName(m)}{m === me && <span className="tabla-tu">Tú</span>}</b><small>{ultimo && <span className="tabla-ultimo">Farolillo rojo, </span>}{sub}</small></span>
      <span className="tabla-pts"><b>{pts ?? "–"}<small> pts</small></b>{extra != null && <small className={extra < 0 ? "bad" : ""}>{extra > 0 ? "+" : ""}{extra}</small>}</span>
    </button>
  );
}
