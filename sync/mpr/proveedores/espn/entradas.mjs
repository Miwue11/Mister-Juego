// Adaptador de ESPN: convierte el `summary` de un partido (rosters y commentary) en entradas del bloque defensivo.
// Solo salen los jugadores que jugaron (appearances = 1). Una estadística que ESPN no manda queda en null (no disponible).
// El estado del partido (`partidoTerminado`) lo pasa quien llama, desde el scoreboard.
import { finDePartido, intervaloDe, movimientos, expulsiones } from "./minutos.mjs";
import { propiasPuerta, rematesDePartido } from "./remates.mjs";
import { enCampoDe } from "./enCampo.mjs";
import { perfilDe } from "./perfil.mjs";
import { creacionDe, creacionDePartido, penaltisCometidosDe } from "./creacion.mjs";
import { penaltisLanzadosDe } from "./penaltis.mjs";
import { normalizar } from "./texto.mjs";

const valor = (stats, nombre) => (stats || []).find(s => s.name === nombre)?.value ?? null;

function entradaDe(p, equipo, formacion, ctx) {
  const jugador = { nombre: p.athlete.displayName, titular: !!p.starter, entra: !!p.subbedIn, sale: !!p.subbedOut };
  const rol = p.position?.abbreviation === "G" ? "portero" : "campo";
  const intervalo = intervaloDe(jugador, ctx.mov, ctx.rojas, ctx.fin);
  return {
    jugador: jugador.nombre, equipo, rol, perfil: perfilDe(p.position?.abbreviation, formacion), partidoTerminado: ctx.partidoTerminado,
    minutos: intervalo ? intervalo.hasta - intervalo.desde : null,
    enCampo: rol === "campo" ? enCampoDe(ctx.remates, equipo, intervalo, ctx.xg) : null,
    creacion: rol === "campo" ? creacionDe(ctx.creacion, jugador.nombre) : null,
    estadisticas: {
      faltas: valor(p.stats, "foulsCommitted"), amarillas: valor(p.stats, "yellowCards"), rojas: valor(p.stats, "redCards"),
      penaltisCometidos: ctx.penaltisCometidos.get(normalizar(jugador.nombre)) || 0,
      // Sin jugadas no se sabe si lanzó alguno: null, no un cero.
      penaltisMarcados: ctx.penaltis ? ctx.penaltis.get(normalizar(jugador.nombre))?.marcados ?? 0 : null,
      penaltisFallados: ctx.penaltis ? ctx.penaltis.get(normalizar(jugador.nombre))?.fallados ?? 0 : null,
      goles: valor(p.stats, "totalGoals"), asistencias: valor(p.stats, "goalAssists"), propias: valor(p.stats, "ownGoals"),
      paradas: rol === "portero" ? valor(p.stats, "saves") : null, golesEncajados: rol === "portero" ? valor(p.stats, "goalsConceded") : null
    }
  };
}

export function entradasDePartido(summary, { partidoTerminado, xg, umbrales = { granOcasionCreada: 0.2, granOcasionFallada: 0.3 } }) {
  const jugadas = summary.commentary || [];
  const fin = finDePartido(jugadas, partidoTerminado);
  const remates = [...rematesDePartido(jugadas), ...propiasPuerta(jugadas, xg)];
  const penaltisCometidos = penaltisCometidosDe(jugadas);
  const penaltis = penaltisLanzadosDe(jugadas);
  const creacion = creacionDePartido(remates, jugadas, xg, umbrales);
  return summary.rosters.flatMap(r => {
    const equipo = r.team.displayName;
    const nombres = r.roster.map(p => p.athlete.displayName);
    const mov = movimientos(jugadas, nombres);
    const rojas = expulsiones(jugadas, nombres);
    return r.roster.filter(p => valor(p.stats, "appearances") === 1)
      .map(p => entradaDe(p, equipo, r.formation, { mov, rojas, fin, partidoTerminado, remates, xg, creacion, penaltisCometidos, penaltis }));
  });
}
