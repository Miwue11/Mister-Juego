// Prototipo de estudio del «MPR 2» (VALOR-004). No lo importa nadie: ni la app, ni el árbitro, ni sync/mpr.
// Cambia tres cosas respecto a sync/mpr/completo: la defensa mezcla equipo y acciones propias, lo que falta se estima a medio
// camino entre «como el resto de su partido» y «normal para su puesto», y el portero usa la dificultad real del tiro si se conoce.
// Entradas: puntuaciones S de 0 a 100 ya comparadas con su puesto (50 = normal). null = no se sabe, nunca cero.

export const CFG = {
  // Cuánto se parece lo que falta a lo que sí se ve (1 = MPR actual, 0 = neutro). Se calibran por separado: 0, 0,25, 0,5, 0,75 y 1
  rhoDefensa: 0.5,      // la mitad que falta de la defensa respecto a la otra mitad
  rhoDimension: 0.5,    // una dimensión entera que falta respecto al resto del partido
  pesoIndividual: 0.5,  // parte de la defensa que sale de las acciones propias. Valor inicial, por calibrar
  pesoGolEvitado: 18,   // igual que defensa-v1.json
  tasaParadas: 0.7      // igual que defensa-v1.json
};

// Defensa de un jugador de campo: lo que concede el equipo con él en el campo y sus propias acciones.
// Si falta una mitad se estima con la otra, sea cual sea. Devuelve { S, visto }: visto = parte de la nota que sale de datos (0 a 1).
export function defensaMixta({ equipo = null, individual = null }, cfg = CFG) {
  if (equipo == null && individual == null) return null;
  const estimar = otra => 50 + cfg.rhoDefensa * (otra - 50);
  const w = cfg.pesoIndividual;
  return {
    S: (1 - w) * (equipo ?? estimar(individual)) + w * (individual ?? estimar(equipo)),
    visto: (equipo == null ? 0 : 1 - w) + (individual == null ? 0 : w)
  };
}

// Portero: goles evitados según la dificultad de cada tiro a puerta (xGOT); sin ella, la tasa media de paradas, como hoy.
export function porteroS({ paradas, goles, xgot = null }, cfg = CFG) {
  if (goles == null || (xgot == null && paradas == null)) return null;
  const esperados = xgot ?? (1 - cfg.tasaParadas) * (paradas + goles);
  return Math.max(0, Math.min(100, 50 + cfg.pesoGolEvitado * (esperados - goles)));
}

// Une las dimensiones con los pesos del puesto. Cada una es un número S o { S, visto }. Lo que falta aporta
// 50 + rhoDimension·(media de lo que hay − 50). `cobertura` solo cuenta lo visto de verdad, no lo estimado.
export function combinar2(dimensiones, pesos, cfg = CFG) {
  const claves = Object.keys(pesos).filter(k => pesos[k] > 0);
  const hay = claves.filter(k => dimensiones[k] != null);
  if (!hay.length) return null;
  const S = k => dimensiones[k].S ?? dimensiones[k], visto = k => dimensiones[k].visto ?? 1;
  const suma = (ks, f = () => 1) => ks.reduce((a, k) => a + pesos[k] * f(k), 0);
  const total = suma(claves), media = suma(hay, S) / suma(hay), presente = suma(hay) / total;
  return {
    bruta: presente * media + (1 - presente) * (50 + cfg.rhoDimension * (media - 50)),
    cobertura: suma(hay, visto) / total
  };
}
