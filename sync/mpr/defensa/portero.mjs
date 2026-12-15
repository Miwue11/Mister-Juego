// Bloque defensivo de un portero con paradas y goles encajados de ESPN (su `shotsFaced` viene siempre a 0: no se usa).
// Remates a puerta recibidos = paradas + goles encajados. Goles evitados = (1 − tasaEsperada)·remates − goles encajados.
// bruta = 50 + pesoGolEvitado·golesEvitados − castigo de tarjetas; nota = conversión común. Sin remates → 50 → 6,5.
// Limitaciones: sin calidad del remate (no es PSxG), un penalti cuenta como un remate más y no se ve la responsabilidad en el gol.
import { aNota } from "./conversion.mjs";
import { castigoDisciplina } from "./disciplina.mjs";
import { camposFaltantes, estadoInicial } from "./estado.mjs";
import { confianzaDe } from "./confianza.mjs";

export const REQUERIDOS_PORTERO = ["paradas", "golesEncajados", "amarillas", "rojas"];

// Tasa de paradas observada y ajustada hacia la esperada (con pocos remates pesa poco la observada).
export function tasaParadas(paradas, encajados, cfg) {
  const remates = paradas + encajados;
  const observada = remates ? paradas / remates : null;
  const ajustada = (paradas + cfg.tasaParadasEsperada * cfg.rematesPrior) / (remates + cfg.rematesPrior);
  return { remates, observada, ajustada };
}

export function notaPortero(entrada, cfg) {
  const faltantes = camposFaltantes(entrada.estadisticas, REQUERIDOS_PORTERO);
  const estado = estadoInicial({ minutos: entrada.minutos, faltantes });
  const base = { estado, faltantes, confianza: confianzaDe(entrada.minutos, REQUERIDOS_PORTERO, faltantes, cfg.confianza) };
  if (estado === "pendiente") return { ...base, bruta: null, nota: null, desglose: null };
  const { paradas, golesEncajados } = entrada.estadisticas;
  const tasa = tasaParadas(paradas, golesEncajados, cfg.portero);
  const golesEvitados = (1 - cfg.portero.tasaParadasEsperada) * tasa.remates - golesEncajados;
  const disciplina = castigoDisciplina({ faltas: 0, ...entrada.estadisticas }, { ...cfg.campo, descontarFaltaDeTarjeta: false });
  const bruta = cfg.base + cfg.portero.pesoGolEvitado * golesEvitados - disciplina.castigo;
  return { ...base, bruta, nota: aNota(bruta, cfg.conversion), desglose: { ...tasa, golesEvitados, amarillas: disciplina.amarillas, rojas: disciplina.rojas } };
}
