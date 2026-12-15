// Castigo de disciplina de un jugador: faltas netas, amarillas y rojas, cada evento contado una sola vez.
// Una falta que acaba en tarjeta ya está en `faltas`: se descuenta una falta por tarjeta para no castigarla dos veces.
// ESPN guarda la doble amarilla como una roja (sin la amarilla), así que no hay doble conteo con ella.

export function castigoDisciplina({ faltas, amarillas, rojas }, cfg) {
  const tarjetas = amarillas + rojas;
  const faltasNetas = cfg.descontarFaltaDeTarjeta ? Math.max(0, faltas - tarjetas) : faltas;
  const castigo = cfg.pesoFalta * faltasNetas + cfg.pesoAmarilla * amarillas + cfg.pesoRoja * rojas;
  return { faltasNetas, amarillas, rojas, castigo };
}
