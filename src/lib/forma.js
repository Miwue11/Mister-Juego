// Forma de un jugador según las notas de sus últimos partidos jugados: "forma", "normal" o "mala".

export const BUENA = 6;   // media de 6 o más: en forma
export const MALA = 2;    // media de 2 o menos: mala racha

// r: notas de las últimas jornadas (null si no jugó). Cuentan las 3 últimas jugadas.
export function estadoForma(r) {
  const jugadas = (r || []).filter(n => n != null).slice(-3);
  if (!jugadas.length) return "normal";
  const media = jugadas.reduce((a, n) => a + n, 0) / jugadas.length;
  return media >= BUENA ? "forma" : media <= MALA ? "mala" : "normal";
}
