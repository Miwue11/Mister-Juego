// Adaptador de ESPN: convierte el `summary` de un partido (rosters y commentary) en entradas del bloque defensivo.
// Solo salen los jugadores que jugaron (appearances = 1). Una estadística que ESPN no manda queda en null (no disponible).
// El estado del partido (`partidoTerminado`) lo pasa quien llama, desde el scoreboard.
import { finDePartido, minutosDe, movimientos, expulsiones } from "./minutos.mjs";
import { perfilDe } from "./perfil.mjs";

const valor = (stats, nombre) => (stats || []).find(s => s.name === nombre)?.value ?? null;

function entradaDe(p, equipo, formacion, mov, rojas, fin, partidoTerminado) {
  const jugador = { nombre: p.athlete.displayName, titular: !!p.starter, entra: !!p.subbedIn, sale: !!p.subbedOut };
  const rol = p.position?.abbreviation === "G" ? "portero" : "campo";
  return {
    jugador: jugador.nombre, equipo, rol, perfil: perfilDe(p.position?.abbreviation, formacion), partidoTerminado,
    minutos: minutosDe(jugador, mov, rojas, fin),
    estadisticas: {
      faltas: valor(p.stats, "foulsCommitted"), amarillas: valor(p.stats, "yellowCards"), rojas: valor(p.stats, "redCards"),
      paradas: rol === "portero" ? valor(p.stats, "saves") : null, golesEncajados: rol === "portero" ? valor(p.stats, "goalsConceded") : null
    }
  };
}

export function entradasDePartido(summary, { partidoTerminado }) {
  const jugadas = summary.commentary || [];
  const fin = finDePartido(jugadas);
  return summary.rosters.flatMap(r => {
    const equipo = r.team.displayName;
    const mov = movimientos(jugadas, equipo);
    const rojas = expulsiones(jugadas, equipo, r.roster.map(p => p.athlete.displayName));
    return r.roster.filter(p => valor(p.stats, "appearances") === 1)
      .map(p => entradaDe(p, equipo, r.formation, mov, rojas, fin, partidoTerminado));
  });
}
