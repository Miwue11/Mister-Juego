// Lo que se escribe en la hoja de puja y si se puede enviar. Nada se recorta a escondidas: si no vale, se dice.
import { formatMillions } from "./format.js";

// «41,5» → 41500000, redondeado al paso sin que el redondeo lo saque de sus límites. Vacío o ilegible: 0.
export function leerCifra(texto, { valor, max, paso }) {
  const n = parseFloat(String(texto).replace(",", "."));
  if (!Number.isFinite(n)) return 0;
  const exacta = Math.round(n * 1e6), redonda = Math.round(exacta / paso) * paso;
  if (exacta <= max && redonda > max) return max;
  if (exacta >= valor && redonda < valor) return valor;
  return redonda;
}

// Por qué no se puede enviar esa puja, o null si vale. `tope` es la puja máxima de verdad.
export function avisoPuja(cantidad, valor, tope) {
  if (tope < valor) return `Te faltan ${formatMillions(valor - tope)} para pujar`;
  if (cantidad > tope) return `Máximo ${formatMillions(tope)}`;
  if (cantidad < valor) return `Mínimo ${formatMillions(valor)}`;
  return null;
}
