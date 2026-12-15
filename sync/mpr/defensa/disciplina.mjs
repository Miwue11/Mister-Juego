// Castigo de disciplina de un jugador: solo las faltas por encima de lo normal de su puesto, más amarillas y rojas.
// Las faltas no siempre son malas (cortan ataques y un defensa comete 1-2 por partido), así que no se castigan las
// primeras: se descuentan las esperadas del perfil (media de StatsBomb abierto) y el exceso pesa poco (pesoFalta).
// Una falta que acaba en tarjeta ya está en `faltas`: se descuenta una por tarjeta para no castigarla dos veces.
// ESPN guarda la doble amarilla como una roja (sin la amarilla), así que tampoco hay doble conteo con ella.

export const faltasEsperadas = (perfil, cfg) => cfg.faltasEsperadasPorPerfil[perfil] ?? cfg.faltasEsperadasDesconocido;

export function castigoDisciplina({ faltas, amarillas, rojas }, cfg, perfil = null) {
  const tarjetas = amarillas + rojas;
  const faltasNetas = cfg.descontarFaltaDeTarjeta ? Math.max(0, faltas - tarjetas) : faltas;
  const esperadas = faltasEsperadas(perfil, cfg);
  const exceso = Math.max(0, faltasNetas - esperadas);
  const castigo = cfg.pesoFalta * exceso + cfg.pesoAmarilla * amarillas + cfg.pesoRoja * rojas;
  return { faltasNetas, faltasEsperadas: esperadas, exceso, amarillas, rojas, castigo };
}
