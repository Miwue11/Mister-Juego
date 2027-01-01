// Lo que el equipo rival remató mientras un jugador estaba en el campo, con el xG propio de cada remate.
// Intervalo [entrada, salida): un remate en el minuto de un cambio cuenta al que entra. El final del partido es inclusivo.
// Se compara por orden de juego (ver `ordenDe`), no por minuto sumado: el 45+3 es anterior al descanso.
import { xgDeRemate } from "../../modelos/xg.mjs";

export function enCampoDe(remates, equipo, intervalo, xgCfg) {
  if (!remates.length || !intervalo) return null;
  const rivales = remates.filter(r => r.equipo !== equipo && r.orden >= intervalo.desdeOrden && r.orden < intervalo.hastaOrden);
  return {
    xgEncajado: rivales.reduce((s, r) => s + xgDeRemate(r, xgCfg), 0),
    golesEncajados: rivales.filter(r => r.gol).length
  };
}
