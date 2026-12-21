// Puntos fantasy EXPERIMENTALES del MPR: nota 0-10 → puntos + eventos que ya puntúan en Mister + asistencias (regla nueva solo del MPR).
//   puntos de la nota = clamp(round(3,5 + 2·(nota − 6)), −4, 12): 6,0 = 4, 7,0 = 6, 8,0 = 8, 9,0 = 10. Calibrada con la J16: la media de las notas de
//   Mister (Mixto 2, sin eventos) es 4,3 puntos y sube ~1,7 por punto de nota MPR (correlación 0,68); la primera versión (5·(nota − 6)) quedaba 1,6 por debajo.
//   eventos = goles según el puesto, penalti, doble amarilla y roja, con `puntosEvento` del juego (sin cambiarlo); la nota ya no los cuenta.
//   asistencias = +2 si es portero o defensa y +1 si es centrocampista o delantero, penalti fallado −2 y gol en propia −2 (reglas nuevas solo del MPR; en Mister no puntúan, −2 es el valor de Comunio).
//   Las rojas y dobles amarillas usan los −6 y −3 del juego. La nota ya baja por estas cosas (dimensiones D y A): se acepta ese doble efecto
//   porque Mister también suma sus eventos encima de la nota de cada fuente, pero los valores nuevos se dejan pequeños.
// No se aplica el capitán ni ninguna liga: son puntos base del jugador para probar el método.
import { puntosEvento } from "../../../shared/reglas.js";

// Con pocos minutos Mister puntúa menos (en la J16, 2,2 de media por debajo de 30 min frente a 4,2 con 75 o más): el centro baja hasta 2 puntos.
const centroPorMinutos = (n, minutos) => n.puntosCentro - n.recortePocosMinutos * (1 - Math.min(1, (minutos ?? n.minutosCompletos) / n.minutosCompletos));

export function puntosFantasyMpr({ nota, minutos = null, eventos = [], pos, asistencias = 0, penaltisFallados = 0, propias = 0 }, cfg) {
  if (nota == null) return null;
  const n = cfg.nota;
  const porNota = Math.max(n.minimo, Math.min(n.maximo, Math.round(centroPorMinutos(n, minutos) + n.puntosPorNota * (nota - n.centro)) + 0));
  const porEventos = (eventos || []).reduce((s, e) => s + puntosEvento(e.c, pos), 0);
  const porAsistencias = (asistencias || 0) * (cfg.asistencia[pos] ?? 1);
  const porCastigos = (penaltisFallados || 0) * cfg.penaltiFallado + (propias || 0) * cfg.propia;
  return { nota: porNota, eventos: porEventos, asistencias: porAsistencias, castigos: porCastigos, total: porNota + porEventos + porAsistencias + porCastigos };
}
