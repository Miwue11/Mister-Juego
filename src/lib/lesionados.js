// Frase de los titulares con problemas: «1 lesionado», «2 lesionados y 1 en duda»… Vacía si están todos bien.
import { tipoLesion } from "../../shared/reglas.js";

export function textoLesionados(jugadores) {
  const cuantos = tipo => jugadores.filter(p => tipoLesion(p.les) === tipo).length;
  const lesion = cuantos("lesion"), duda = cuantos("duda");
  return [lesion && `${lesion} lesionado${lesion === 1 ? "" : "s"}`, duda && `${duda} en duda`].filter(Boolean).join(" y ");
}
