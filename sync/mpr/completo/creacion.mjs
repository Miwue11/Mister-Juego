// Dimensión C (creación) de un jugador de campo: xA, xG propio, grandes ocasiones creadas y pases clave, cada uno por 90 minutos
// y normalizado con la referencia de su perfil. S = media ponderada; con pocos minutos se acerca a 50 (min/60) para no premiar muestras cortas.
import { sDe } from "./estadistica.mjs";

export function creacionC(creacion, minutos, perfil, cfg, referencias) {
  const ref = referencias[perfil];
  if (!creacion || !minutos || !ref) return null;
  const por90 = Object.fromEntries(["xa", "xg", "oc", "pc"].map(k => [k, creacion[k] * 90 / minutos]));
  const s = Object.fromEntries(Object.keys(por90).map(k => [k, sDe(por90[k], ref[k])]));
  const bruta = Object.entries(cfg.creacion.pesos).reduce((a, [k, w]) => a + w * s[k], 0);
  const f = Math.min(1, minutos / cfg.minutosCompletos);
  return { S: 50 + (bruta - 50) * f, componentes: { xa: creacion.xa, xg: creacion.xg, oc: creacion.oc, pc: creacion.pc }, por90 };
}
