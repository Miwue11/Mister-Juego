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

// ---------- Cláusulas: cada subida es un 20 % sobre la cláusula que ya tiene (interés compuesto) y, como en
// Mister, cuesta un 40 % de lo que sube. Las mismas cuentas (en el mismo orden) las hacen las reglas de la base
// de datos para comprobar los precios. ----------
export const SUBIDA_PCT = 0.2;
export const COSTE_PCT = 0.4;
export const clausulaBaseDe = (compra, valor, c) => Math.round(Math.max(+compra || 0, +valor || 0) * cfg(c).clausulaPct / 100);
// Cláusula sin subidas: la base del fichaje o el % del valor actual, lo que sea mayor.
export const clausulaInicial = (f, valor, c) => Math.max(+f.clausulaBase || 0, Math.round((+valor || 0) * cfg(c).clausulaPct / 100));
// Cláusula con n subidas: la inicial × (1 + 20 %)^n.
export const clausulaN = (f, valor, c, n) => Math.round(clausulaInicial(f, valor, c) * Math.pow(1 + cfg(c).subidaPct / 100, n));
export const clausulaDe = (f, valor, c) => clausulaN(f, valor, c, +f.subidas || 0);
// Coste de pasar de n a n+1 subidas: el 40 % de lo que sube la cláusula.
export const costeSubida = (f, valor, c, n) => Math.round(COSTE_PCT * (clausulaN(f, valor, c, n + 1) - clausulaN(f, valor, c, n)));
// Bajar de n a n-1 subidas devuelve la mitad de lo que cuesta ese escalón.
export const devolucionBajada = (f, valor, c, n) => Math.round(costeSubida(f, valor, c, n - 1) / 2);
