// Tarjeta de inicio de un clausulazo: el jugador, quién lo pierde y a cuánto pasa su cláusula.
import { Escudo, Foto, PosTag } from "../../components/ui.jsx";
import { displayName, formatMillions } from "../../lib/format.js";

// «Roger Brugué, de Agustín»: ↓ 4,42M → 22,09M.
export function Clausula({ e, j }) {
  const p = { ...j.porId[e.jugador], id: e.jugador };
  const d = (e.despues || 0) - (e.antes || 0);
  return (
    <div className={`act-item ${e.autor === j.me ? "mio" : ""}`}>
      <p className="act-frase"><b>{p.n || "Jugador"}</b>, de <b>{displayName(e.autor)}</b></p>
      <div className="act-fila">
        <span className="act-lado"><Escudo eq={p.eq} esc={p.esc} size={26} />{p.pos ? <PosTag pos={p.pos} /> : null}<span className="act-avg">{p.pts ?? "–"}</span></span>
        <span className="act-foto"><Foto p={p} /></span>
        <span className={`act-dif ${d >= 0 ? "up" : "down"}`}>{d >= 0 ? "↑" : "↓"} {formatMillions(Math.abs(d)).replace(" M", "M")}</span>
        <span className="act-flecha" aria-hidden="true">→</span>
        <b className="act-cant">{formatMillions(e.despues).replace(" M", "M")}</b>
      </div>
    </div>
  );
}
