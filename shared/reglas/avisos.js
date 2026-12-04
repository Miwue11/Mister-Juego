// Avisos por liga: cada móvil guarda en usuarios/{uid}.ligasSinAvisos las ligas que ha silenciado. Lo usan la app
// (el interruptor de Liga → Avisos) y el árbitro (para no mandar avisos de esas ligas).

// ¿Ese móvil ha quitado los avisos de esta liga?
export function ligaSilenciada(ligasSinAvisos, codigo) {
  return (ligasSinAvisos || []).includes(codigo);
}
