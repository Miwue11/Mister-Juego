// Cambios puros sobre una alineación en edición (sin React): intercambiar a dos jugadores y recortar el once
// al cambiar de formación. Los usa useAlineacion; aquí se pueden probar sin pantalla.
import { parseFormacion } from "../../shared/reglas.js";

// Intercambia los papeles de a y b (titular, banquillo o fuera), cada uno en el sitio del otro.
// Si el capitán deja el once, la capitanía pasa al que entra por él.
export function intercambiar({ titulares, banquillo, capitan }, a, b) {
  const cambia = lista => lista.map(x => (x === a ? b : x === b ? a : x));
  const t2 = cambia(titulares);
  const cap = capitan === a && !t2.includes(a) ? b : capitan === b && !t2.includes(b) ? a : capitan;
  return { titulares: t2, banquillo: cambia(banquillo), capitan: t2.includes(cap) ? cap : null };
}

// Titulares que caben en la formación nueva (se quedan los primeros de cada línea); posDe(id) da su puesto.
export function recortarOnce(titulares, formacion, posDe) {
  const max = parseFormacion(formacion), cuenta = {};
  return titulares.filter(id => { const ps = posDe(id); cuenta[ps] = (cuenta[ps] || 0) + 1; return cuenta[ps] <= max[ps]; });
}
