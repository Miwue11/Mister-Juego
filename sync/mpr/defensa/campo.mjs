// Bloque defensivo de un jugador de campo. Dos partes, cada evento contado una sola vez:
//   1) Disciplina (lo único individual que ESPN da por jugador): castigo = 3·(faltasNetas − esperadas del puesto, si sobran) + 15·amarillas + 50·rojas.
//   2) Impacto «en el campo» (ver enCampo.mjs): peligro y goles que el equipo concedió en sus minutos, ponderado por perfil.
// bruta = 50 + impacto − castigo − errores (propia 8, penalti cometido 10); nota = conversión común (50 → 6,5). El impacto es lo que deja subir la nota por encima de 6,5.
// Sin remates del partido no hay impacto: la nota sale solo de la disciplina (techo 6,5), el estado sigue «disponible»,
// `parcial` es true y la confianza baja. No se infieren intercepciones, entradas ni despejes: ESPN no los da por jugador.
import { aNota } from "./conversion.mjs";
import { castigoDisciplina } from "./disciplina.mjs";
import { impactoEnCampo } from "./enCampo.mjs";
import { camposFaltantes, estadoInicial } from "./estado.mjs";
import { confianzaDe } from "./confianza.mjs";

export const REQUERIDOS_CAMPO = ["faltas", "amarillas", "rojas"];

export function notaCampo(entrada, cfg) {
  const faltantes = camposFaltantes(entrada.estadisticas, REQUERIDOS_CAMPO);
  const estado = estadoInicial({ minutos: entrada.minutos, faltantes });
  const impacto = estado === "pendiente" ? null : impactoEnCampo({ ...entrada.enCampo, minutos: entrada.minutos, perfil: entrada.perfil }, cfg);
  const sinImpacto = impacto ? [] : ["enCampo"];
  const base = {
    estado, faltantes, parcial: estado !== "pendiente" && !impacto,
    confianza: confianzaDe(entrada.minutos, [...REQUERIDOS_CAMPO, "enCampo"], [...faltantes, ...sinImpacto], cfg.confianza)
  };
  if (estado === "pendiente") return { ...base, bruta: null, nota: null, desglose: null };
  const d = castigoDisciplina(entrada.estadisticas, cfg.campo, entrada.perfil);
  // Errores que acaban en gol: gol en propia y penalti cometido, castigo propio del culpable (el gol ya cuenta en lo que concede el equipo).
  const e = entrada.estadisticas;
  const errores = cfg.campo.pesoPropia * (e.propias || 0) + cfg.campo.pesoPenaltiCometido * (e.penaltisCometidos || 0);
  const bruta = cfg.base + (impacto?.impacto ?? 0) - d.castigo - errores;
  return { ...base, bruta, nota: aNota(bruta, cfg.conversion), desglose: { ...d, errores, enCampo: impacto } };
}
