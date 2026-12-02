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

// ---------- Cláusulas: cada subida añade un 20 % de la base y cuesta el doble que la anterior. ----------
export const SUBIDA_PCT = 0.2;
export const COSTE_PRIMERA = 0.05;
// Cláusula: un % del valor (150 % = ×1,5) y cada subida suma un % de la cláusula base. Las mismas
// cuentas (en el mismo orden) las hacen las reglas de la base de datos para comprobar los precios.
export const clausulaBaseDe = (compra, valor, c) => Math.round(Math.max(+compra || 0, +valor || 0) * cfg(c).clausulaPct / 100);
export const clausulaDe = (f, valor, c) =>
  Math.max(+f.clausulaBase || 0, Math.round((+valor || 0) * cfg(c).clausulaPct / 100)) + (+f.subidas || 0) * Math.round((+f.clausulaBase || 0) * cfg(c).subidaPct / 100);
export const costeSubida = (base, n) => Math.round(COSTE_PRIMERA * base * 2 ** n);
// Bajar un escalón devuelve la mitad de lo que costó ese escalón.
export const devolucionBajada = (base, n) => Math.round(costeSubida(base, n - 1) / 2);
