// Valores de las reglas de la liga: en palabras para leerlos y en su campo para proponer uno nuevo (el dinero, en millones).
import { OPCIONES, opcionValida } from "../../../shared/reglas.js";
import { formatMillions, formatRatio } from "../../lib/format.js";

// «Sí», «No», el nombre de la opción, «9 M», «17:00» o el número.
export function valorTxt(clave, v) {
  const o = OPCIONES[clave];
  if (o?.tipo === "bool") return v ? "Sí" : "No";
  if (o?.tipo === "millones") return formatMillions(v);
  if (clave === "cierreHora") return `${v}:00`;
  return (o?.tipo === "sel" && o.valores[v]) || String(v);
}

// Lo que aparece en el campo al elegir la regla: su valor de ahora (en las de sí o no, el contrario).
export function campoDe(clave, v) {
  const o = OPCIONES[clave];
  if (o?.tipo === "bool") return v ? "no" : "si";
  return o?.tipo === "millones" ? formatRatio(v / 1e6) : String(v ?? "");
}

// El valor que se propone a partir de lo escrito en el campo, dentro de lo permitido.
export function valorDeCampo(clave, texto) {
  const o = OPCIONES[clave];
  if (o.tipo === "bool") return texto === "si";
  if (o.tipo === "sel") return texto in o.valores ? texto : Object.keys(o.valores)[0];
  const n = parseFloat(String(texto).replace(",", ".")) || 0;
  return opcionValida(clave, o.tipo === "millones" ? n * 1e6 : n);
}
