// Creación y acciones decisivas por jugador desde los remates y jugadas de ESPN (todo en el mismo partido):
//   xG propio del tirador (sin penaltis), xA = xG de los remates que asistió, pases clave = remates (sin penalti) que asistió,
//   grandes ocasiones creadas (asistidas con xG ≥ umbral), grandes ocasiones falladas (tirador, xG ≥ umbral, sin gol, no bloqueadas)
//   y penaltis marcados/fallados. El nombre del tirador y del asistente viene de `participants` de ESPN.
// Sin remates con coordenadas en el partido devuelve null (no un cero: no se sabe).
import { xgDeRemate } from "../../modelos/xg.mjs";
import { normalizar } from "./texto.mjs";

const TIPOS_FALLABLES = /^(shot-off-target|shot-on-target|shot-hit-woodwork)$/;
const vacio = () => ({ xg: 0, xa: 0, pc: 0, oc: 0, grandesFalladas: 0, penaltisMarcados: 0, penaltisFallados: 0 });

export function creacionDePartido(remates, jugadas, xgCfg, umbrales) {
  if (!remates.length) return null;
  const por = new Map();
  const de = nombre => { const k = normalizar(nombre); if (!por.has(k)) por.set(k, vacio()); return por.get(k); };
  for (const r of remates) {
    if (r.penalti) { if (r.tirador && r.gol) de(r.tirador).penaltisMarcados++; continue; }
    const xg = xgDeRemate(r, xgCfg);
    if (r.tirador) {
      const t = de(r.tirador);
      t.xg += xg;
      if (!r.gol && xg >= umbrales.granOcasionFallada && TIPOS_FALLABLES.test(r.tipo)) t.grandesFalladas++;
    }
    if (r.asistente) { const a = de(r.asistente); a.xa += xg; a.pc++; if (xg >= umbrales.granOcasionCreada) a.oc++; }
  }
  for (const j of jugadas) {
    if (!/^penalty---(missed|saved)/.test(j.play?.type?.type || "")) continue;
    const nombre = j.play.participants?.[0]?.athlete?.displayName; if (nombre) de(nombre).penaltisFallados++;
  }
  return por;
}

// Lo de un jugador (por nombre) o ceros si no tuvo ninguna acción; null si el partido no trae remates.
export const creacionDe = (porJugador, nombre) => porJugador ? { ...vacio(), ...(porJugador.get(normalizar(nombre)) || {}) } : null;

// Penaltis cometidos por jugador (texto «Penalty conceded by NOMBRE (Equipo)»), también los de mano que ESPN manda sin participantes.
export function penaltisCometidosDe(jugadas) {
  const por = new Map();
  for (const j of jugadas) {
    const m = String(j.text || "").match(/^Penalty conceded by (.+?) \(/);
    if (m) por.set(normalizar(m[1]), (por.get(normalizar(m[1])) || 0) + 1);
  }
  return por;
}
