// Bloque defensivo de un jugador de campo, solo con lo que ESPN da por jugador: faltas, amarillas y rojas.
// bruta = 50 − (pesoFalta·faltasNetas + pesoAmarilla·amarillas + pesoRoja·rojas). Un cero real (sin faltas) da 50 → 6,5.
// Limitación: la bruta nunca pasa de 50, así que esta nota solo baja de 6,5; no reconoce acciones defensivas buenas
// (intercepciones, entradas, despejes) porque ESPN no las da por jugador y aquí no se infieren.
import { aNota } from "./conversion.mjs";
import { castigoDisciplina } from "./disciplina.mjs";
import { camposFaltantes, estadoInicial } from "./estado.mjs";
import { confianzaDe } from "./confianza.mjs";

export const REQUERIDOS_CAMPO = ["faltas", "amarillas", "rojas"];

export function notaCampo(entrada, cfg) {
  const faltantes = camposFaltantes(entrada.estadisticas, REQUERIDOS_CAMPO);
  const estado = estadoInicial({ minutos: entrada.minutos, faltantes });
  const base = { estado, faltantes, confianza: confianzaDe(entrada.minutos, REQUERIDOS_CAMPO, faltantes, cfg.confianza) };
  if (estado === "pendiente") return { ...base, bruta: null, nota: null, desglose: null };
  const d = castigoDisciplina(entrada.estadisticas, cfg.campo);
  const bruta = cfg.base - d.castigo;
  return { ...base, bruta, nota: aNota(bruta, cfg.conversion), desglose: d };
}
