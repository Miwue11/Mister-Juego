// Una fila de la clasificación, como en Mister: puesto, avatar, nombre, una línea de datos y los puntos grandes.
import { displayName } from "../../lib/format.js";
import { Avatar } from "../../components/Avatar.jsx";

// Fila tocable de un miembro.
export function FilaTabla({ puesto, m, me, sub, pts, extra, onClick }) {
  return (
    <button type="button" className={`tabla-fila ${m === me ? "me" : ""}`} onClick={onClick}>
      <span className="tabla-puesto">{puesto}</span>
      <Avatar m={m} />
      <span className="tabla-nm"><b>{displayName(m)}</b><small>{sub}</small></span>
      <span className="tabla-pts"><b>{pts ?? "–"}<small> pts</small></b>{extra != null && <small className={extra < 0 ? "bad" : ""}>{extra > 0 ? "+" : ""}{extra}</small>}</span>
    </button>
  );
}
