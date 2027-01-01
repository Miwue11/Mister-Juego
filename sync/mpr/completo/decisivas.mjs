// Dimensión A (acciones decisivas): goles, penaltis, asistencias, goles en propia, penaltis fallados, expulsiones y grandes ocasiones falladas.
// s suma puntos con signo; S = 50 + 50·tanh(s / escala): sin nada decisivo 50 (neutro), un gol ≈ 79, dos ≈ 94.
// No se encoge por minutos: un gol vale lo mismo en 20 minutos que en 90. Si faltan los goles o asistencias, la dimensión no está disponible.

export function decisivasA(entrada, cfg) {
  const e = entrada.estadisticas, c = entrada.creacion, d = cfg.decisivas;
  if (e.goles == null || e.asistencias == null || e.propias == null) return null;
  const penMarcados = e.penaltisMarcados ?? 0, penFallados = e.penaltisFallados ?? null, falladas = c?.grandesFalladas ?? 0;
  const golesJuego = Math.max(0, e.goles - penMarcados);
  const s = d.gol * golesJuego + d.penaltiMarcado * penMarcados + d.asistencia * e.asistencias
    - d.propia * e.propias - d.roja * (e.rojas || 0) - d.penaltiFallado * (penFallados ?? 0) - d.granOcasionFallada * falladas;
  return { S: 50 + 50 * Math.tanh(s / d.escala), componentes: { goles: e.goles, penaltisMarcados: penMarcados, asistencias: e.asistencias, propias: e.propias, rojas: e.rojas || 0, penaltisFallados: penFallados, grandesFalladas: falladas } };
}
