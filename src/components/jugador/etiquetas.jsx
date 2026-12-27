// Etiquetas pequeñas de un jugador o miembro: puntos con su color, puesto, nombre de miembro y subida o bajada del día.
import { POS, nivelDimension, nivelNota, nivelPts } from "../../../shared/reglas.js";
import { displayName, formatMillions } from "../../lib/format.js";
import { memberStyle } from "../../lib/members.js";
import { Icono } from "../Iconos.jsx";

// Puntos en su caja de color (escala Comuniazo). Sin puntos: un reloj si su partido está por jugar (pendiente), «–» si no.
export const Pts = ({ v, className = "", pendiente = false }) => <b className={`ptsc ${nivelPts(v)} ${className}`}>{v == null ? <SinPuntos pendiente={pendiente} /> : String(v).replace(".", ",")}</b>;
const SinPuntos = ({ pendiente }) => pendiente
  ? <span className="sin-pts" role="img" aria-label="Partido pendiente" title="Partido pendiente"><Icono n="reloj" t={14} /></span>
  : <span className="sin-pts" role="img" aria-label="Sin puntuación" title="Sin puntuación">–</span>;

// Media de puntos con un decimal; el color de la escala va en la cifra, no en el fondo.
export const Media = ({ v }) => <b className={`media-c ${nivelPts(v)}`}>{v == null ? "–" : (+v).toFixed(1).replace(".", ",")}</b>;

// Nota 0-10 del MPR en su caja de color (rojo < 5, naranja, amarillo, verde, azul 8+).
export const NotaMpr = ({ v, className = "" }) => <b className={`ptsc ${nivelNota(v)} ${className}`}>{v == null ? "–" : v.toFixed(1).replace(".", ",")}</b>;
// Puntuación 0-100 de una dimensión del MPR, con el mismo color.
export const DimMpr = ({ v }) => <b className={`ptsc ${nivelDimension(v)}`}>{v == null ? "–" : Math.round(v)}</b>;

// Etiqueta del puesto (PT, DF, MC, DL) con su color.
export const PosTag = ({ pos }) => <span className={`tag pos p${pos}`}>{POS[pos] || "?"}</span>;

// Nombre de un miembro de la liga con su color.
export const Miembro = ({ m }) => m ? <span className="tag own" style={memberStyle(m)}>{displayName(m)}</span> : null;

// Subida o bajada de hoy, como en Mister: flecha verde arriba o roja abajo con la cantidad.
export const Delta = ({ v, vp }) => {
  const d = (+v || 0) - (+vp || 0);
  if (!vp || !d) return null;
  const txt = Math.abs(d) >= 1e6 ? formatMillions(Math.abs(d)) : `${Math.abs(d).toLocaleString("es-ES")}`;
  return <span className={`delta ${d > 0 ? "up" : "down"}`} aria-label={`${d > 0 ? "Sube" : "Baja"} ${txt} hoy`}><i aria-hidden="true">{d > 0 ? "▲" : "▼"}</i>{txt}</span>;
};
