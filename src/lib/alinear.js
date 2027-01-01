// Cambios puros sobre una alineación en edición (sin React): intercambiar a dos jugadores y cambiar de
// formación. Los usa useAlineacion; aquí se pueden probar sin pantalla.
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

// Nadie apartado por un cambio de formación.
export const SIN_APARTADOS = { ids: [], capitan: null };

// A quien mueves a mano ya no se le devuelve solo al once: su sitio lo has decidido tú.
export const olvidarApartados = (apartados, movidos) => ({
  ids: apartados.ids.filter(id => !movidos.includes(id)),
  capitan: movidos.includes(apartados.capitan) ? null : apartados.capitan
});

// Cambia de formación sin perder a nadie por el camino: quien no cabe queda «apartado» y vuelve a su hueco
// (con la capitanía, si la tenía) al elegir una formación donde quepa. `puedeVolver(id)` descarta a los que ya
// no son tuyos o has puesto en el banquillo.
export function cambiarFormacion({ titulares, capitan }, apartados, formacion, posDe, puedeVolver) {
  const candidatos = [...titulares, ...apartados.ids.filter(id => !titulares.includes(id) && puedeVolver(id))];
  const quedan = recortarOnce(candidatos, formacion, posDe);
  const cap = [capitan, apartados.capitan].find(id => quedan.includes(id)) ?? null;
  const ids = candidatos.filter(id => !quedan.includes(id));
  return { titulares: quedan, capitan: cap, apartados: { ids, capitan: [capitan, apartados.capitan].find(id => ids.includes(id)) ?? null } };
}
