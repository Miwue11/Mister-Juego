// Valor de una regla de la liga en palabras («Sí», «No», el nombre de la opción o el número).
import { OPCIONES } from "../../../shared/reglas.js";

export function valorTxt(clave, v) {
  const o = OPCIONES[clave];
  if (o?.tipo === "bool") return v ? "Sí" : "No";
  return (o?.tipo === "sel" && o.valores[v]) || String(v);
}
