// Remates de un partido de ESPN: de las jugadas con coordenadas saca minuto, equipo, posición, cabezazo, penalti y gol.
// ESPN da las coordenadas de cada equipo en su propio sentido de ataque (100 = portería rival). Un remate sin
// coordenadas o sin equipo se descarta (no se inventa su posición).
import { minutoDe } from "./texto.mjs";

const ES_REMATE = /^(shot-|goal$|penalty)/;

export function rematesDePartido(jugadas) {
  return jugadas
    .filter(j => ES_REMATE.test(j.play?.type?.type || "") && j.play.fieldPositionX != null && j.play.fieldPositionY != null && j.play.team?.displayName)
    .map(j => ({
      minuto: minutoDe(j.time?.displayValue), equipo: j.play.team.displayName,
      x: j.play.fieldPositionX, y: j.play.fieldPositionY, tipo: j.play.type.type,
      cabeza: /header/i.test(j.text || ""), penalti: /^penalty/.test(j.play.type.type) || /penalty/i.test(j.text || ""),
      gol: j.play.type.type === "goal" || !!j.play.scoringPlay
    }))
    .filter(r => r.minuto != null);
}
