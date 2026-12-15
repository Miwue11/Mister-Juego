// Confianza (0-100), independiente de la nota: 100 · min(1, minutos / minutosCompletos) · cobertura.
// Cobertura = proporción de estadísticas exigidas que sí llegaron.

export function confianzaDe(minutos, requeridos, faltantes, cfg) {
  if (minutos == null) return 0;
  const cobertura = requeridos.length ? (requeridos.length - faltantes.length) / requeridos.length : 0;
  return Math.round(100 * Math.min(1, minutos / cfg.minutosCompletos) * cobertura * 10) / 10;
}
