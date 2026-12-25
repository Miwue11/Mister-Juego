// La jornada para la que vale el once que guardas ahora: la que antes empieza de las que aún no han
// empezado (la actual, o la siguiente si la actual ya está en juego).
import { primerPartido } from "../../../shared/reglas.js";

export function siguienteJornada(actual, calendario = {}, desde = 0, ahora = Date.now()) {
  const todas = { ...calendario };
  if (actual?.numero) todas[actual.numero] = actual;   // la actual trae los partidos al día
  const porEmpezar = Object.entries(todas)
    .map(([n, c]) => ({ numero: +n, partidos: c?.partidos || [], inicio: primerPartido(c?.partidos || []) }))
    .filter(x => x.numero >= desde && x.inicio > ahora && Number.isFinite(x.inicio))
    .sort((a, b) => a.inicio - b.inicio);
  return porEmpezar[0] || null;
}
