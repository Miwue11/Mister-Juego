// ¿Está un jugador pendiente de jugar? Su partido de la jornada vista aún no ha empezado y la jornada sigue abierta.
// Se pinta con «?»; el «–» queda para quien no ha jugado nada en un partido ya disputado.
import { estadoEquipos } from "../../../shared/reglas.js";

export function pendienteDe(j, id) {
  if (j.jornadaJuego?.cerrada) return false;
  const eq = j.porId?.[id]?.eq ?? j.puntosEnVivo?.[id]?.eq;
  const e = estadoEquipos(j.actual?.partidos)[eq];
  return !!e && !e.empezado;
}
