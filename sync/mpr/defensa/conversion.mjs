// Conversión de la puntuación bruta (escala 0-100, 50 = partido normal) a nota de 0 a 10.
// MPR = centro + amplitud · tanh((bruta − 50) / escala), recortada a [mínimo, máximo] y redondeada a una décima.
// Con los valores de serie, bruta 50 → 6,5; el cálculo no sabe nada de goles, cronistas ni reglas fantasy.

export function aNota(bruta, conversion) {
  const { centro, amplitud, escala, minimo, maximo } = conversion;
  const nota = centro + amplitud * Math.tanh((bruta - 50) / escala);
  return Math.round(Math.min(maximo, Math.max(minimo, nota)) * 10) / 10;
}
