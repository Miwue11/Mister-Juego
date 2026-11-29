// Piezas pequeñas de interfaz del juego.
import { useEffect, useState } from "react";
import { MISTER_CDN } from "../config/constants.js";
import { POS } from "../../shared/reglas.js";
import { displayName, formatMillions } from "../lib/format.js";
import { memberStyle } from "../lib/members.js";

const cdn = u => (typeof u === "string" && u.startsWith(MISTER_CDN) ? u : null);

export function Foto({ p }) {
  const [bad, setBad] = useState(false);
  const url = cdn(p?.f) || (p?.id ? `${MISTER_CDN}file/cdn-common/players/${encodeURIComponent(p.id)}.png` : null);
  if (!url || bad) return <div className="ph" aria-hidden="true" />;
  return <img className="ph" alt="" loading="lazy" src={url} onError={() => setBad(true)} />;
}

export function Escudo({ eq, esc, size = 18 }) {
  const [bad, setBad] = useState(false);
  const url = cdn(esc) || (eq ? `${MISTER_CDN}file/cdn-common/teams/${eq}.png` : null);
  if (!url || bad) return null;
  return <img className="crest" alt="" width={size} height={size} src={url} onError={() => setBad(true)} />;
}

export const PosTag = ({ pos }) => <span className={`tag pos p${pos}`}>{POS[pos] || "?"}</span>;
export const Miembro = ({ m }) => m ? <span className="tag own" style={memberStyle(m)}>{displayName(m)}</span> : null;

// Fila de jugador: foto, nombre, puesto y equipo; a la derecha lo que haga falta.
export function Jugador({ p, sub, right, onClick, className = "" }) {
  return (
    <button type="button" className={`jrow ${className}`} onClick={onClick}>
      <Foto p={p} />
      <span className="jrow-main">
        <span className="pn">{p.n || p.nombre || p.id}</span>
        <span className="sub"><PosTag pos={p.pos} /> <Escudo eq={p.eq} esc={p.esc} /> {sub}</span>
      </span>
      <span className="jrow-r">{right}</span>
    </button>
  );
}

export function Hoja({ onClose, children, title }) {
  useEffect(() => {
    const k = e => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  return (
    <div className="hoja-bg" onClick={onClose}>
      <div className="hoja" role="dialog" aria-modal="true" onClick={e => e.stopPropagation()}>
        <div className="row"><h2>{title}</h2><button className="btn ghost sm" onClick={onClose}>Cerrar</button></div>
        {children}
      </div>
    </div>
  );
}

export function useAhora(cada = 1000) {
  const [t, setT] = useState(Date.now());
  useEffect(() => { const i = setInterval(() => setT(Date.now()), cada); return () => clearInterval(i); }, [cada]);
  return t;
}

export function Cuenta({ hasta }) {
  const ahora = useAhora();
  const s = Math.max(0, Math.round((hasta - ahora) / 1000));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60;
  if (!hasta) return null;
  if (s === 0) return <span>cerrando…</span>;
  return <span className="mono">{h ? `${h} h ` : ""}{m} min{h ? "" : ` ${x} s`}</span>;
}

export const M = ({ v }) => <b className="mono">{formatMillions(v)}</b>;

export function Dato({ k, v, cls = "" }) {
  return <div className={`dato ${cls}`}><span className="k">{k}</span><span className="n">{v}</span></div>;
}
