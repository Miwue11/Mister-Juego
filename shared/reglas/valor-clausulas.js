// Valor de los jugadores (el de Mister ± el ajuste de la liga) y cláusulas con sus subidas.
import { cfg } from "./liga.js";

// ---------- Valor (mixto): el de Mister ± un ajuste de nuestra liga, como mucho ±20 %. ----------
export const AJUSTE_MAX = 0.2;
export const valorJuego = (valorMister, ajuste = 0) =>
  Math.max(100000, Math.round(((+valorMister || 0) * (1 + Math.max(-AJUSTE_MAX, Math.min(AJUSTE_MAX, +ajuste || 0)))) / 1e4) * 1e4);

// Tras una venta: si se paga mucho más que el valor, el jugador sube (un cuarto de la prima, con tope).
export const nuevoAjuste = (ajuste, pagado, valor) => {
  const prima = valor > 0 ? pagado / valor - 1 : 0;
  return Math.max(-AJUSTE_MAX, Math.min(AJUSTE_MAX, (+ajuste || 0) + prima / 4));
};

// ---------- Cláusulas, exactamente como en Mister: cada salto suma un tercio de la cláusula inicial (sin
// interés compuesto) y cuesta un 40 % de lo que sube. Las reglas de la base de datos hacen las mismas
// cuentas, en el mismo orden, para comprobar los precios. ----------
export const PASO_CLAUSULA = 1 / 3;
export const COSTE_PCT = 0.4;
export const clausulaBaseDe = (compra, valor, c) => Math.round(Math.max(+compra || 0, +valor || 0) * cfg(c).clausulaPct / 100);
// Cláusula sin subidas: la base del fichaje o el % del valor actual, lo que sea mayor.
export const clausulaInicial = (f, valor, c) => Math.max(+f.clausulaBase || 0, Math.round((+valor || 0) * cfg(c).clausulaPct / 100));
// Lo que suma cada salto: un tercio de la cláusula inicial.
export const pasoClausula = (f, valor, c) => Math.round(clausulaInicial(f, valor, c) * PASO_CLAUSULA);
// Cláusula con n saltos: la inicial + n saltos.
export const clausulaN = (f, valor, c, n) => clausulaInicial(f, valor, c) + n * pasoClausula(f, valor, c);
export const clausulaDe = (f, valor, c) => clausulaN(f, valor, c, +f.subidas || 0);
// Coste de pasar de n a n+1 saltos: el 40 % de lo que sube la cláusula.
export const costeSubida = (f, valor, c, n) => Math.round(COSTE_PCT * (clausulaN(f, valor, c, n + 1) - clausulaN(f, valor, c, n)));
// Bajar de n a n-1 saltos devuelve la mitad de lo que cuesta ese salto.
export const devolucionBajada = (f, valor, c, n) => Math.round(costeSubida(f, valor, c, n - 1) / 2);

// Coste de pasar de `desde` a `hasta` saltos de una vez (negativo = lo que recuperas al bajar).
export function costeCambio(f, valor, c, desde, hasta) {
  let total = 0;
  for (let n = desde; n < hasta; n++) total += costeSubida(f, valor, c, n);
  for (let n = desde; n > hasta; n--) total -= devolucionBajada(f, valor, c, n);
  return total;
}

// Deuda máxima: lo que se puede quedar en negativo. Es juegoSaldos.limite, que el árbitro calcula como la puja máxima
// por encima del saldo (un % del valor de la plantilla). Sin cifra del árbitro, no hay deuda.
export const deudaMaxima = limite => Math.max(0, +limite || 0);
// ¿Se puede pagar `importe` con `saldo`? Vale quedarse en negativo hasta la deuda máxima (clausulazos, cesiones, ofertas y subidas).
export const puedePagar = (saldo, importe, limite) => (+saldo || 0) - importe >= -deudaMaxima(limite);

// Salto más alto que se puede pagar partiendo de `actual`, con `disponible` (saldo + deuda) y un tope de pasos.
export function maxSaltos(f, valor, c, actual, disponible, maxPasos = 12) {
  let n = actual, gastado = 0;
  while (n < actual + maxPasos && gastado + costeSubida(f, valor, c, n) <= disponible) gastado += costeSubida(f, valor, c, n++);
  return n;
}
