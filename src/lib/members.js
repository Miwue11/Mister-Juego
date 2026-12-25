// Estilo con el color del miembro (--mc), para que cada uno y sus jugadores se distingan.
// Los colores muy claros (blanco, amarillo) llevan además texto oscuro encima y un borde visible.

const LIGHT = { "#ffffff": { edge: "#bfb3b0", ink: "#5b4b50", on: "#3a1520" }, "#f2c230": { ink: "#7a5a00", on: "#3a2a00" } };

// Colores de la liga actual (los pone JuegoProvider); si falta alguno, uno sacado del nombre.
let registro = {};
// Colores elegidos por los miembros de la liga abierta.
export const setColores = r => { registro = r || {}; };
const PALETA = ["#e03131", "#1f8ef0", "#2fa84f", "#f2c230", "#9b5de5", "#ff8c1a", "#00b8a9", "#f15bb5"];
const hash = m => [...String(m)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
// Solo dejamos pasar un hex #rrggbb: así un color manipulado (p. ej. url(...) para delatar quién lo mira)
// nunca entra en la variable CSS --mc; si no es válido, usamos un color sacado del nombre.
const HEX = /^#[0-9a-fA-F]{6}$/;
// Color de un miembro.
export const memberColor = m => {
  const c = registro[m];
  return typeof c === "string" && HEX.test(c) ? c : PALETA[hash(m) % PALETA.length];
};
// Letra que se lee sobre un color: blanca si contrasta 4,5:1 y, si no, casi negra.
export function tintaSobre(hex) {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 1.05 / (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05) >= 4.5 ? "#fff" : "#0b1118";
}
// Estilo con el color del miembro (para etiquetas y bordes).
export function memberStyle(m) {
  if (!m) return undefined;
  const c = memberColor(m);
  const x = LIGHT[c];
  return { "--mc": c, "--mc-on": x?.on || tintaSobre(c), ...(x?.edge && { "--mc-edge": x.edge }), ...(x?.ink && { "--mc-ink-l": x.ink }) };
}
