// Piezas de un jugador: foto, escudo, puesto, puntos con su color, racha, rival, semáforo y la fila de lista.
import { useEffect, useState } from "react";
import { MISTER_CDN } from "../config/constants.js";
import { POS, nivelPts } from "../../shared/reglas.js";
import { displayName, formatMillions, nombreCorto } from "../lib/format.js";
import { memberStyle } from "../lib/members.js";
import { useJuego } from "../state/JuegoProvider.jsx";

// Solo vale una URL de imagen del CDN de Mister (las demás se ignoran).
export const cdn = u => (typeof u === "string" && u.startsWith(MISTER_CDN) ? u : null);

// Foto del jugador: primero la de FutbolFantasy (la de esta temporada, con la camiseta actual);
// si no hay o falla, la de Mister; y si tampoco, el hueco.
export function Foto({ p, grande = false }) {
  const j = useJuego();
  const [fallos, setFallos] = useState(0);
  const ff = j?.fotos?.[p?.id];
  useEffect(() => setFallos(0), [p?.id, ff]);
  const urls = [
    ff ? (grande ? ff.replace("/thumb/150x150/", "/thumb/300x300/") : ff) : null,
    cdn(p?.f) || (p?.id ? `${MISTER_CDN}file/cdn-common/players/${encodeURIComponent(p.id)}.png` : null)
  ].filter(Boolean);
  const url = urls[fallos];
  if (!url) return <div className="ph" aria-hidden="true" />;
  // Las de FutbolFantasy son de medio cuerpo: se recortan a la cara dentro del círculo.
  if (ff && fallos === 0) return <span className="ph ph-ff"><img alt="" loading="lazy" width="150" height="150" src={url} onError={() => setFallos(f => f + 1)} /></span>;
  return <img className="ph" alt="" loading="lazy" width="150" height="150" src={url} onError={() => setFallos(f => f + 1)} />;
}

// Escudo del equipo: el de la tabla de LaLiga que guarda la app de cláusulas (jornada/laliga) y, si no, el del CDN de Mister.
export function Escudo({ eq, esc, size = 18 }) {
  const j = useJuego();
  const [bad, setBad] = useState(false);
  const tabla = j?.laliga?.equipos?.[eq]?.escudo;
  const url = cdn(esc) || (typeof tabla === "string" && tabla.startsWith("https://") ? tabla : null) || (eq ? `${MISTER_CDN}file/cdn-common/teams/${eq}.png` : null);
  useEffect(() => setBad(false), [url]);
  if (!url || bad) return null;
  return <img className="crest" alt="" width={size} height={size} src={url} onError={() => setBad(true)} />;
}

// Puntos en su caja de color (escala Comuniazo).
export const Pts = ({ v, className = "" }) => <b className={`ptsc ${nivelPts(v)} ${className}`}>{v == null ? "–" : String(v).replace(".", ",")}</b>;

// Etiqueta del puesto (PT, DF, MC, DL) con su color.
export const PosTag = ({ pos }) => <span className={`tag pos p${pos}`}>{POS[pos] || "?"}</span>;

// Nombre de un miembro de la liga con su color.
export const Miembro = ({ m }) => m ? <span className="tag own" style={memberStyle(m)}>{displayName(m)}</span> : null;

// Barras de racha: últimas 5 jornadas (gris si no jugó).
export function Racha({ r, numeros }) {
  if (!r?.length) return null;
  return (
    <span className={`racha ${numeros ? "num" : ""}`} aria-label={`Últimas jornadas: ${r.map(x => x ?? "–").join(", ")}`}>
      {r.map((x, i) => (
        <i key={i} className={nivelPts(x)}
          style={{ height: numeros ? undefined : `${x == null ? 3 : Math.max(3, Math.min(16, 3 + x))}px` }}>{numeros ? (x ?? "–") : null}</i>
      ))}
    </span>
  );
}

// Subida o bajada de hoy, como en Mister: flecha verde arriba o roja abajo con la cantidad.
export const Delta = ({ v, vp }) => {
  const d = (+v || 0) - (+vp || 0);
  if (!vp || !d) return null;
  const txt = Math.abs(d) >= 1e6 ? formatMillions(Math.abs(d)) : `${Math.abs(d).toLocaleString("es-ES")}`;
  return <span className={`delta ${d > 0 ? "up" : "down"}`} aria-label={`${d > 0 ? "Sube" : "Baja"} ${txt} hoy`}><i aria-hidden="true">{d > 0 ? "▲" : "▼"}</i>{txt}</span>;
};

// Próximo rival del equipo del jugador («vs» en casa, «@» fuera).
export function Rival({ eq }) {
  const j = useJuego();
  const r = j?.rivales?.[eq];
  if (!r || r.estado === "played") return null;
  return <span className="rival" title="Próximo rival">{r.casa ? "vs" : "@"} <Escudo eq={r.rival} size={14} /></span>;
}

// Fila de jugador al estilo Mister: foto con puesto, nombre, equipo y rival, racha, puntos y media; a la derecha lo que haga falta.
// Semáforo del jugador: rojo lesionado, ámbar no jugó la última jornada, verde jugó.
export function estadoJugador(p) {
  if (!p) return null;
  if (p.les) return ["rojo", `Lesionado: ${p.les}`];
  const r = p.r || [];
  if (!r.length) return null;
  return r[r.length - 1] == null ? ["ambar", "No jugó la última jornada"] : ["verde", "Jugó la última jornada"];
}

// Punto de color con el estado del jugador (jugó, duda, lesionado, sancionado…).
export function Semaforo({ p }) {
  const e = estadoJugador(p);
  return e ? <span className={`semaforo ${e[0]}`} role="img" aria-label={e[1]} title={e[1]} /> : null;
}

// Fila de jugador en una lista: foto, nombre, rival, racha, puntos y lo de la derecha.
export function Jugador({ p, sub, right, onClick, className = "" }) {
  return (
    <button type="button" className={`jrow ${className}`} onClick={onClick}>
      <span className="jfoto"><Foto p={p} /><PosTag pos={p.pos} /><Semaforo p={p} /></span>
      <span className="jrow-main">
        <span className="pn">{nombreCorto(p.n || p.nombre) || p.id}</span>
        <span className="sub"><Escudo eq={p.eq} esc={p.esc} size={14} /><Rival eq={p.eq} />{sub}</span>
      </span>
      <Racha r={p.r} />
      <span className="jpts"><b>{p.pts ?? "–"}</b><small>{p.avg != null ? String(p.avg).replace(".", ",") : ""}</small></span>
      <span className="jrow-r">{right}<Delta v={p.v} vp={p.vp} /></span>
    </button>
  );
}
