// Piezas pequeñas de interfaz del juego.
import { useEffect, useState } from "react";
import { MISTER_CDN } from "../config/constants.js";
import { POS } from "../../shared/reglas.js";
import { displayName, formatMillions } from "../lib/format.js";
import { memberStyle } from "../lib/members.js";
import { useJuego } from "../state/JuegoProvider.jsx";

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

// Barras de racha: últimas 5 jornadas (gris si no jugó).
export function Racha({ r, numeros }) {
  if (!r?.length) return null;
  return (
    <span className={`racha ${numeros ? "num" : ""}`} aria-label={`Últimas jornadas: ${r.map(x => x ?? "–").join(", ")}`}>
      {r.map((x, i) => (
        <i key={i} className={x == null ? "nj" : x >= 10 ? "top" : x >= 6 ? "bien" : x >= 2 ? "med" : "mal"}
          style={{ height: numeros ? undefined : `${x == null ? 3 : Math.max(3, Math.min(16, 3 + x))}px` }}>{numeros ? (x ?? "–") : null}</i>
      ))}
    </span>
  );
}

export const Delta = ({ v, vp }) => {
  const d = (+v || 0) - (+vp || 0);
  if (!vp || !d) return null;
  return <span className={`delta ${d > 0 ? "up" : "down"}`}>{d > 0 ? "▲" : "▼"} {Math.abs(d) >= 1e6 ? formatMillions(Math.abs(d)) : `${Math.round(Math.abs(d) / 1000)} k`}</span>;
};

export function Rival({ eq }) {
  const j = useJuego();
  const r = j?.rivales?.[eq];
  if (!r || r.estado === "played") return null;
  return <span className="rival" title="Próximo rival">{r.casa ? "vs" : "@"} <Escudo eq={r.rival} size={14} /></span>;
}

// Fila de jugador al estilo Mister: foto con puesto, nombre, equipo y rival, racha, puntos y media; a la derecha lo que haga falta.
export function Jugador({ p, sub, right, onClick, className = "" }) {
  return (
    <button type="button" className={`jrow ${className}`} onClick={onClick}>
      <span className="jfoto"><Foto p={p} /><PosTag pos={p.pos} /></span>
      <span className="jrow-main">
        <span className="pn">{p.les && <span className="les" title={p.les}>✚</span>}{p.n || p.nombre || p.id}</span>
        <span className="sub"><Escudo eq={p.eq} esc={p.esc} size={14} /><Rival eq={p.eq} />{sub}</span>
      </span>
      <Racha r={p.r} />
      <span className="jpts"><b>{p.pts ?? "–"}</b><small>{p.avg != null ? String(p.avg).replace(".", ",") : ""}</small></span>
      <span className="jrow-r">{right}</span>
    </button>
  );
}

// Cabecera de ficha con todos los datos del jugador (en las hojas de pujar, clausular y gestionar).
export function Ficha({ p, valor }) {
  const j = useJuego();
  const r0 = j?.rivales?.[p.eq];
  const r = r0 && r0.estado !== "played" ? r0 : null;
  return (
    <div className="ficha">
      <div className="ficha-top">
        <span className="jfoto big"><Foto p={p} /><PosTag pos={p.pos} /></span>
        <div className="ficha-id">
          <span className="sub"><Escudo eq={p.eq} esc={p.esc} size={16} />{p.les && <span className="les-t">✚ {p.les}</span>}</span>
          {r && <span className="sub">{r.estado === "playing" ? "Jugando" : "Próximo"}: {r.casa ? "en casa ante" : "visita a"} <Escudo eq={r.rival} size={16} /> {new Date(r.ts).toLocaleString("es-ES", { weekday: "short", day: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Madrid" })}</span>}
        </div>
      </div>
      <div className="datos d4">
        <Dato k="Valor" v={<>{formatMillions(valor ?? p.v)} <Delta v={p.v} vp={p.vp} /></>} />
        <Dato k="Puntos" v={p.pts ?? "–"} />
        <Dato k="Media" v={p.avg != null ? String(p.avg).replace(".", ",") : "–"} />
        <Dato k="Racha 5" v={(p.r || []).reduce((a, x) => a + (+x || 0), 0)} />
      </div>
      {p.r?.length > 0 && <div className="ficha-racha"><span className="k">Últimas jornadas</span><Racha r={p.r} numeros /></div>}
    </div>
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
