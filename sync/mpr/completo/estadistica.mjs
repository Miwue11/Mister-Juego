// Normalización por percentil: un valor por 90 minutos se compara con la distribución histórica de su perfil (StatsBomb abierto).
// percentil (rango medio: los empates cuentan la mitad) → z de la normal → puntuación S = 50 + 16,67·z con z recortada a ±3.
// 50 = un jugador medio de su perfil; es la misma escala que usa la dimensión defensiva.

// Inversa de la normal (Abramowitz-Stegun 26.2.23, error < 5e-4).
export function zDeP(p) {
  const q = p < 0.5 ? p : 1 - p, t = Math.sqrt(-2 * Math.log(q));
  const z = t - (2.515517 + 0.802853 * t + 0.010328 * t * t) / (1 + 1.432788 * t + 0.189269 * t * t + 0.001308 * t ** 3);
  return p < 0.5 ? -z : z;
}

// Percentil (0-1) de un valor dentro de una tabla ordenada de percentiles de la referencia, con rango medio.
export function percentilDe(valor, tabla) {
  const menores = tabla.filter(v => v < valor).length, iguales = tabla.filter(v => v === valor).length;
  return Math.min(0.99, Math.max(0.01, (menores + iguales / 2) / tabla.length));
}

export const sDe = (valor, tabla) => 50 + 16.67 * Math.max(-3, Math.min(3, zDeP(percentilDe(valor, tabla))));
