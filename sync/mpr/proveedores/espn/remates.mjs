// Remates de un partido de ESPN: de las jugadas con coordenadas saca minuto, equipo, posición, cabezazo, penalti y gol.
// ESPN da las coordenadas de cada equipo en su propio sentido de ataque (100 = portería rival). Un remate sin
// coordenadas o sin equipo se descarta (no se inventa su posición). Incluye los goles de cabeza y de falta («goal---header»).
// ESPN pone en `participants` al tirador y, si el texto dice «Assisted by», al asistente.
import { minutoDe, ordenDe } from "./texto.mjs";

const ES_REMATE = /^(shot-|goal|penalty---)/;

export function rematesDePartido(jugadas) {
  return jugadas
    .filter(j => ES_REMATE.test(j.play?.type?.type || "") && j.play.fieldPositionX != null && j.play.fieldPositionY != null && j.play.team?.displayName)
    .map(j => ({
      minuto: minutoDe(j.time?.displayValue), orden: ordenDe(j), equipo: j.play.team.displayName,
      x: j.play.fieldPositionX, y: j.play.fieldPositionY, tipo: j.play.type.type,
      cabeza: /header/i.test(j.text || ""), penalti: /^penalty/.test(j.play.type.type) || /penalty/i.test(j.text || ""),
      gol: /^goal|scored$/.test(j.play.type.type) || !!j.play.scoringPlay,
      tirador: j.play.participants?.[0]?.athlete?.displayName ?? null,
      asistente: /Assisted by/.test(j.text || "") ? j.play.participants?.[1]?.athlete?.displayName ?? null : null
    }))
    .filter(r => r.minuto != null);
}

// Goles en propia puerta: ESPN pone en `team` al equipo que se beneficia, así que cuentan como un gol que le marcó ese equipo al otro.
// No traen coordenadas: llevan un xG fijo (cfg.xgPropiaPuerta). Sin tirador ni asistente: no suman a la creación de nadie.
export function propiasPuerta(jugadas, xgCfg) {
  return jugadas
    .filter(j => j.play?.type?.type === "own-goal" && j.play.team?.displayName && minutoDe(j.time?.displayValue) != null)
    .map(j => ({ minuto: minutoDe(j.time.displayValue), orden: ordenDe(j), equipo: j.play.team.displayName, tipo: "own-goal", gol: true, propia: true, cabeza: false, penalti: false, tirador: null, asistente: null, xgFijo: xgCfg.xgPropiaPuerta }));
}
