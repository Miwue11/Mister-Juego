// Combina las dimensiones disponibles con los pesos del perfil. Las no disponibles (P, E o las que falten datos) no se penalizan:
// su peso se reparte en proporción entre las que sí hay. `cobertura` = peso original de las disponibles (0-1) y baja la confianza.

export function combinar(dimensiones, pesos) {
  const disponibles = Object.entries(dimensiones).filter(([k, d]) => d && pesos[k] > 0);
  const total = disponibles.reduce((a, [k]) => a + pesos[k], 0);
  if (!total) return null;
  const usados = Object.fromEntries(disponibles.map(([k]) => [k, pesos[k] / total]));
  const bruta = disponibles.reduce((a, [k, d]) => a + usados[k] * d.S, 0);
  const perdidas = Object.keys(pesos).filter(k => pesos[k] > 0 && !usados[k]);
  return { bruta, pesosUsados: usados, cobertura: total / Object.values(pesos).reduce((a, b) => a + b, 0), noDisponibles: perdidas };
}
