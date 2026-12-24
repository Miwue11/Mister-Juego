// Estado de un jugador y su círculo: cruz roja si está lesionado, «?» amarillo si está en duda, y si no un punto
// de color (verde jugó la última jornada, ámbar no jugó).
import { tipoLesion } from "../../../shared/reglas.js";
import { Icono } from "../Iconos.jsx";

// Estado del jugador: [clase, texto] o null si no hay nada que decir.
export function estadoJugador(p) {
  if (!p) return null;
  const tipo = tipoLesion(p.les);
  if (tipo === "duda") return ["duda", `En duda: ${p.les}`];
  if (tipo === "lesion") return ["lesion", `Lesionado: ${p.les}`];
  const r = p.r || [];
  if (!r.length) return null;
  return r[r.length - 1] == null ? ["ambar", "No jugó la última jornada"] : ["verde", "Jugó la última jornada"];
}

// Círculo con el estado del jugador; lesión y duda llevan su icono dentro. `soloAviso`: calla si todo va bien.
export function Semaforo({ p, soloAviso = false }) {
  const e = estadoJugador(p);
  if (!e || (soloAviso && e[0] === "verde")) return null;
  const icono = e[0] === "lesion" || e[0] === "duda" ? <Icono n={e[0]} t="100%" /> : null;
  return <span className={`semaforo ${e[0]}`} role="img" aria-label={e[1]} title={e[1]}>{icono}</span>;
}
