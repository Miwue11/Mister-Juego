// Prototipo de estudio del «MPR 2» (VALOR-004). No lo importa nadie: ni la app, ni el árbitro, ni sync/mpr.
// Cambia tres cosas respecto a sync/mpr/completo: la defensa mezcla equipo y acciones propias, lo que falta se estima a medio
// camino entre «como el resto de su partido» y «normal para su puesto», y el portero usa la dificultad real del tiro si se conoce.
// Entradas: puntuaciones S de 0 a 100 ya comparadas con su puesto (50 = normal). null = no se sabe, nunca cero.

export const CFG = {
  rho: 0.5,             // cuánto se parece lo que falta a lo que sí se ve (1 = MPR actual, 0 = neutro). Valor inicial, por calibrar
  pesoIndividual: 0.5,  // parte de la defensa que sale de las acciones propias. Valor inicial, por calibrar
  pesoGolEvitado: 18,   // igual que defensa-v1.json
  tasaParadas: 0.7      // igual que defensa-v1.json
};

// Defensa de un jugador de campo: lo que concede el equipo con él en el campo y sus propias acciones.
export function defensaMixta({ equipo, individual }, cfg = CFG) {
  if (equipo == null) return individual ?? null;
  const propia = individual ?? 50 + cfg.rho * (equipo - 50);
  return (1 - cfg.pesoIndividual) * equipo + cfg.pesoIndividual * propia;
}

// Portero: goles evitados según la dificultad de cada tiro a puerta (xGOT); sin ella, la tasa media de paradas, como hoy.
export function porteroS({ paradas, goles, xgot = null }, cfg = CFG) {
  if (goles == null || (xgot == null && paradas == null)) return null;
  const esperados = xgot ?? (1 - cfg.tasaParadas) * (paradas + goles);
  return Math.max(0, Math.min(100, 50 + cfg.pesoGolEvitado * (esperados - goles)));
}

// Une las dimensiones con los pesos del puesto. Lo que falta aporta 50 + rho·(media de lo visto − 50).
export function combinar2(dimensiones, pesos, cfg = CFG) {
  const claves = Object.keys(pesos).filter(k => pesos[k] > 0);
  const vistas = claves.filter(k => dimensiones[k] != null);
  if (!vistas.length) return null;
  const suma = ks => ks.reduce((a, k) => a + pesos[k], 0);
  const media = vistas.reduce((a, k) => a + pesos[k] * dimensiones[k], 0) / suma(vistas);
  const cobertura = suma(vistas) / suma(claves);
  return { bruta: cobertura * media + (1 - cobertura) * (50 + cfg.rho * (media - 50)), cobertura };
}
