// Tarjeta de inicio de un clausulazo: el jugador, quién lo pierde y a cuánto pasa su cláusula.
import { VerEquipo } from "../../components/VerEquipo.jsx";
import { useAbrirJugador } from "../../state/pantallaJugador.js";
import { Escudo, Foto, PosTag } from "../../components/ui.jsx";
import { displayName, formatMillions } from "../../lib/format.js";

// «Roger Brugué, de Ana»: ↓ 4,42M → 22,09M.
export function Clausula({ e, j }) {
  const abrir = useAbrirJugador();
  const p = { ...j.porId[e.jugador], id: e.jugador };
  const d = (e.despues || 0) - (e.antes || 0);
  return (
    <div className={`act-item ${e.autor === j.me ? "mio" : ""}`}>
      <p className="act-frase"><button type="button" className="act-nombre" onClick={() => abrir(p.id)}>{p.n || "Jugador"}</button>, de <VerEquipo m={e.autor}><b>{displayName(e.autor)}</b></VerEquipo></p>
      <div className="act-fila">
        <span className="act-lado"><Escudo eq={p.eq} esc={p.esc} size={26} />{p.pos ? <PosTag pos={p.pos} /> : null}<span className="act-avg">{p.pts ?? "–"}</span></span>
        <button type="button" className="act-foto" onClick={() => abrir(p.id)} aria-label={`Ver a ${p.n || "este jugador"}`}><Foto p={p} /></button>
        <span className={`act-dif ${d >= 0 ? "up" : "down"}`}>{d >= 0 ? "↑" : "↓"} {formatMillions(Math.abs(d)).replace(" M", "M")}</span>
        <span className="act-flecha" aria-hidden="true">→</span>
        <b className="act-cant">{formatMillions(e.despues).replace(" M", "M")}</b>
      </div>
    </div>
  );
}
