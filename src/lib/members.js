// Estilo con el color del miembro (--mc), para que cada uno y sus jugadores se distingan.
// Los colores muy claros (blanco, amarillo) llevan además texto oscuro encima y un borde visible.
import { MEMBER_COLORS } from "../config/constants.js";

const LIGHT = { "#ffffff": { edge: "#bfb3b0", ink: "#5b4b50", on: "#3a1520" }, "#f2c230": { ink: "#7a5a00", on: "#3a2a00" } };

export const memberColor = m => MEMBER_COLORS[m] || "#8a6b70";
export function memberStyle(m) {
  if (!m) return undefined;
  const c = memberColor(m);
  const x = LIGHT[c];
  return { "--mc": c, ...(x?.edge && { "--mc-edge": x.edge }), ...(x?.ink && { "--mc-ink-l": x.ink }), ...(x?.on && { "--mc-on": x.on }) };
}
