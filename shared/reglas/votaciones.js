// Votaciones, arreglos puntuales y escala de color de los puntos.

// Se aprueba con mayoría absoluta de los miembros de la liga.
export const mayoria = total => Math.floor(total / 2) + 1;
// Votos que cuentan: solo los de miembros que siguen en la liga (el de quien se va deja de contar).
export const votosVigentes = (prop, miembros) => Object.entries(prop.votos || {}).filter(([m]) => !Array.isArray(miembros) || miembros.includes(m)).map(([, v]) => v);
// miembros: la lista de nombres actuales (o, solo para pruebas, el número de miembros).
export function resultadoVoto(prop, ahora = Date.now(), miembros = 5) {
  const total = Array.isArray(miembros) ? miembros.length : miembros;
  const votos = votosVigentes(prop, miembros);
  const si = votos.filter(v => v === true).length, no = votos.filter(v => v === false).length;
  const necesarios = mayoria(total);
  if (si >= necesarios) return "aprobada";
  if (total - no < necesarios) return "rechazada";
  if (ahora >= (prop.plazo || 0)) return si >= necesarios ? "aprobada" : "rechazada";
  return null;
}

// Equipos creados antes del arreglo del fallo de la plantilla aleatoria (ver firestore.rules).
export const ARREGLO_PLANTILLA = 1796161200000;

// Escala de color de los puntos, como Comuniazo: rojo (negativo), naranja, amarillo, verde y azul (10 o más).
export const nivelPts = x => (x == null || !Number.isFinite(+x) ? "nj" : +x < 0 ? "neg" : +x < 2 ? "mal" : +x < 5 ? "med" : +x < 10 ? "bien" : "top");
// Mismos colores para la nota 0-10 del MPR (como SofaScore): rojo < 5 · naranja 5-6 · amarillo 6-7 · verde 7-8 · azul 8 o más.
export const nivelNota = x => (x == null || !Number.isFinite(+x) ? "nj" : +x < 5 ? "neg" : +x < 6 ? "mal" : +x < 7 ? "med" : +x < 8 ? "bien" : "top");
// Y para la puntuación 0-100 de cada dimensión del MPR (50 = jugador medio de su puesto).
export const nivelDimension = x => (x == null || !Number.isFinite(+x) ? "nj" : +x < 30 ? "neg" : +x < 45 ? "mal" : +x < 58 ? "med" : +x < 70 ? "bien" : "top");
