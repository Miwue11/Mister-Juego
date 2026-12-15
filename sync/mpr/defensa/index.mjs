// Punto de entrada del bloque defensivo del MPR: nota defensiva de cada jugador de una lista de entradas normalizadas.
// Entrada: { jugador, equipo, rol: "portero"|"campo", perfil, minutos|null, partidoTerminado,
//   estadisticas: { faltas, amarillas, rojas, paradas, golesEncajados } (null = no disponible) }.
// Salida: la nota, su estado, confianza y desglose, más el peso del perfil para que quien combine decida cuánto cuenta.
// Es independiente: no importa nada del motor fantasy ni de las notas de cronistas o SofaScore.
import { notaCampo } from "./campo.mjs";
import { notaPortero } from "./portero.mjs";
import { marcarCorreccion } from "./estado.mjs";

export function notaDefensiva(entrada, cfg, previa = null) {
  const calculo = entrada.rol === "portero" ? notaPortero(entrada, cfg) : notaCampo(entrada, cfg);
  const resultado = {
    jugador: entrada.jugador, equipo: entrada.equipo, rol: entrada.rol, perfil: entrada.perfil ?? null,
    pesoDefensivo: cfg.pesoPorPerfil[entrada.perfil] ?? null,
    minutos: entrada.minutos, provisional: !entrada.partidoTerminado, version: cfg.version, ...calculo
  };
  return marcarCorreccion(previa, resultado);
}

export const notasDefensivas = (entradas, cfg, previas = {}) => entradas.map(e => notaDefensiva(e, cfg, previas[e.jugador]));
