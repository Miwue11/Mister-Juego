// MPR completo: una sola nota 0-10 por jugador que une creación (C), defensa (D) y acciones decisivas (A) con los pesos de su perfil.
// Progresión (P) y eficacia (E) NO están disponibles con ESPN: su peso se reparte entre las demás y la confianza baja en proporción.
// Reutiliza el bloque defensivo (`defensa/`) como dimensión D, con el factor de perfil desactivado (el peso ya lo pone la dimensión).
// Es independiente: no importa nada del motor fantasy ni de las notas de cronistas o SofaScore.
import { notaDefensiva } from "../defensa/index.mjs";
import { aNota } from "../defensa/conversion.mjs";
import { creacionC } from "./creacion.mjs";
import { decisivasA } from "./decisivas.mjs";
import { combinar } from "./combinar.mjs";
import { destacados } from "./destacados.mjs";

const acotar = v => Math.max(0, Math.min(100, v));
const r1 = v => Math.round(v * 10) / 10;

// cfg = { defensa, completo, referencias }. `defensa.enCampo.usarFactorPerfil` se fuerza a false aquí.
export function notaCompleta(entrada, cfg) {
  const defensa = { ...cfg.defensa, enCampo: { ...cfg.defensa.enCampo, usarFactorPerfil: false } };
  const d = notaDefensiva(entrada, defensa);
  const base = { jugador: entrada.jugador, equipo: entrada.equipo, rol: entrada.rol, perfil: entrada.perfil, minutos: entrada.minutos, provisional: !entrada.partidoTerminado, version: cfg.completo.version };
  const pesos = cfg.completo.pesosPorPerfil[entrada.perfil];
  if (d.estado === "pendiente" || !pesos) return { ...base, estado: "pendiente", nota: null, confianza: 0, dimensiones: null };
  const campo = entrada.rol === "campo";
  const dimensiones = {
    D: { S: acotar(d.bruta), componentes: { bruta: d.bruta, ...d.desglose } },
    C: campo ? creacionC(entrada.creacion, entrada.minutos, entrada.perfil, cfg.completo, cfg.referencias) : null,
    A: campo ? decisivasA(entrada, cfg.completo) : null,
    P: null, E: null
  };
  const c = combinar(dimensiones, pesos);
  if (!c) return { ...base, estado: "pendiente", nota: null, confianza: 0, dimensiones: null };
  const confianza = r1(100 * Math.min(1, entrada.minutos / cfg.completo.minutosCompletos) * c.cobertura);
  return {
    ...base, estado: d.estado, bruta: c.bruta, nota: aNota(c.bruta, cfg.defensa.conversion), confianza,
    cobertura: Math.round(c.cobertura * 100) / 100, pesos: c.pesosUsados, noDisponibles: [...new Set([...cfg.completo.noDisponibles, ...c.noDisponibles])],
    dimensiones, destacados: destacados(dimensiones, entrada, cfg.completo), parcial: !entrada.creacion && campo
  };
}

export const notasCompletas = (entradas, cfg) => entradas.map(e => notaCompleta(e, cfg));
