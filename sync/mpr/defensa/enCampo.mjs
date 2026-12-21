// Impacto defensivo «mientras estaba en el campo»: peligro y goles que el equipo concedió en los minutos del jugador.
//   concedido  = (1 − λ)·xG encajado + λ·goles encajados (dos medidas del mismo peligro, mezcladas: no se suman)
//   esperado   = referencia por 90 · minutos / 90 (lo que concede un equipo medio en ese tiempo)
//   diferencia = esperado − concedido
//   impacto    = clamp(k · diferencia · factorPerfil, ±máximo)       (puntos de la escala bruta 0-100)
// factorPerfil = peso defensivo del perfil / peso del central: un central recibe todo el crédito y un delantero casi nada,
// porque el dato es del equipo y no de sus acciones. Sin remates en el partido no hay dato: devuelve null (no un cero).

// Con `enCampo.usarFactorPerfil === false` (MPR completo) el factor es 1: el peso del perfil ya lo pone la dimensión defensiva.
export function factorPerfil(perfil, cfg) {
  if (cfg.enCampo.usarFactorPerfil === false) return 1;
  const pesos = cfg.pesoPorPerfil;
  return perfil in pesos ? pesos[perfil] / pesos.central : cfg.enCampo.factorPerfilDesconocido;
}

export function impactoEnCampo({ xgEncajado, golesEncajados, minutos, perfil }, cfg) {
  if (xgEncajado == null || golesEncajados == null || minutos == null) return null;
  const c = cfg.enCampo;
  const concedido = (1 - c.pesoGoles) * xgEncajado + c.pesoGoles * golesEncajados;
  const esperado = c.referenciaPor90 * minutos / 90;
  const diferencia = esperado - concedido;
  const factor = factorPerfil(perfil, cfg);
  const impacto = Math.max(-c.maximo, Math.min(c.maximo, c.puntosPorXg * diferencia * factor));
  return { xgEncajado, golesEncajados, concedido, esperado, diferencia, factorPerfil: factor, impacto };
}
