// Lo que el equipo rival remató mientras un jugador estaba en el campo, con el xG propio de cada remate.
// Intervalo [desde, hasta): un remate en el minuto de un cambio cuenta al que entra. El final del partido es inclusivo.
// Aproximación: ESPN da el minuto entero y los descuentos se suman (45'+1' = 46), sin distinguir partes.
import { xgDeRemate } from "../../modelos/xg.mjs";

export function enCampoDe(remates, equipo, intervalo, fin, xgCfg) {
  if (!remates.length || !intervalo) return null;
  const rivales = remates.filter(r => r.equipo !== equipo && r.minuto >= intervalo.desde && (r.minuto < intervalo.hasta || intervalo.hasta >= fin));
  return {
    xgEncajado: rivales.reduce((s, r) => s + xgDeRemate(r, xgCfg), 0),
    golesEncajados: rivales.filter(r => r.gol).length
  };
}
