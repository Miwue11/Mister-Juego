// Formato de números, fechas y nombres. Funciones puras.
export const displayName = name => (name === "Agustin" ? "Agustín" : name || "?");

// Euros con puntos de miles.
export const formatMoney = n => Math.round(+n || 0).toLocaleString("es-ES");

// Número con coma decimal y los decimales indicados.
export const formatDecimal = (n, digits = 1) =>
  (Math.round((+n || 0) * 10 ** digits) / 10 ** digits).toLocaleString("es-ES");

// Número con coma decimal.
export const formatRatio = n => String(n).replace(".", ",");

// "1.000.000" → 1000000 ; "-5.000" → -5000 ; "" → 0
export function parseAmount(text) {
  const t = String(text ?? "").trim();
  const digits = t.replace(/\D/g, "");
  if (!digits) return 0;
  return t.startsWith("-") ? -Number(digits) : Number(digits);
}

// Fecha y hora corta («1 dic, 21:09»).
export const formatWhen = ts =>
  ts ? new Date(ts).toLocaleString("es-ES", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "";

// «1 jugador» / «3 jugadores».
export const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

// 8500000 → «8,5 M»
export const formatMillions = n =>
  `${((+n || 0) / 1e6).toLocaleString("es-ES", { maximumFractionDigits: 2 })} M`;

// Cambio con signo: +217.000 / −1.364.000
export const formatSigned = n => `${+n > 0 ? "+" : +n < 0 ? "−" : ""}${formatMoney(Math.abs(+n || 0))}`;

// Nombre corto de un futbolista como en Mister: inicial del nombre y el resto ("Iván Romero" → "I. Romero",
// "Jon Ander Olasagasti" → "J. Ander Olasagasti"). Un solo nombre o uno ya abreviado se deja igual.
export function nombreCorto(nombre = "") {
  const partes = String(nombre).trim().split(/\s+/);
  if (partes.length < 2 || partes[0].endsWith(".")) return partes.join(" ");
  return `${partes[0][0]}. ${partes.slice(1).join(" ")}`;
}

// Tiempo que falta hasta ts, corto como en Mister: "1d 14h", "5h 20m", "12m" (o "" si ya pasó).
export function quedaEn(ts, ahora = Date.now()) {
  const m = Math.floor((ts - ahora) / 6e4);
  if (!(m > 0)) return "";
  const d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60);
  return d ? `${d}d ${h}h` : h ? `${h}h ${m % 60}m` : `${m}m`;
}
