// Mercado: jugadores en venta, pujas, oferta de la liga y cierre.
import { cfg } from "./liga.js";

// ---------- Mercado ----------
// Oferta de la liga por un jugador que pones en venta: su valor, o al estilo Mister entre −5 % y +5 %.
export function ofertaMaquinaDe(valor, modo = "mister", r = Math.random()) {
  if (modo === "valor") return Math.round(valor);
  return Math.max(100000, Math.round((valor * (0.95 + 0.1 * r)) / 100) * 100);
}

// Dinero de lo que `m` ya ha aceptado vender y se cobra en el cierre del mercado: la oferta de la liga por sus
// jugadores en venta y las ofertas de otros miembros que ha aceptado («acordadas»). Cuenta ya para el saldo futuro
// y para lo que puede gastar. Con `fichajes`, solo cuenta lo que sigue siendo suyo y no está cedido (como el cierre).
export function ventasAceptadas(m, items = [], ofertas = [], fichajes = null) {
  const suyo = id => !fichajes || (fichajes[String(id)]?.dueno === m && !fichajes[String(id)]?.cesion);
  const deLaLiga = (items || []).filter(i => i.vendedor === m && i.oferta?.estado === "aceptada" && suyo(i.id)).reduce((a, i) => a + (+i.oferta.cantidad || 0), 0);
  const deMiembros = (ofertas || []).filter(o => o.a === m && o.estado === "acordada" && suyo(o.playerId)).reduce((a, o) => a + (+o.cantidad || 0), 0);
  return deLaLiga + deMiembros;
}
// Plazas que ocupa `m` en su plantilla: sus jugadores (sin los que tiene cedidos de otro) más las compras que ya le han
// aceptado y se completan en el cierre del mercado, para que una venta aceptada no falle luego por plantilla llena.
export const plazasOcupadas = (m, plantilla = [], ofertas = []) =>
  (plantilla || []).filter(p => !p.cedidoPor).length + (ofertas || []).filter(o => o.de === m && o.estado === "acordada").length;
// ¿Está la plantilla de `m` llena? Con la plantilla llena no se puede iniciar nada que sume un jugador.
export const plantillaLlena = (m, plantilla, ofertas, c) => plazasOcupadas(m, plantilla, ofertas) >= cfg(c).maxPlantilla;

// Lo que puede quedarse en negativo (el % de la liga sobre el valor de su plantilla) y, si ya ha aceptado ventas, ese dinero también.
export const deudaConVentas = (valorPlantilla, ventas, c) => Math.max(0, pujaMaxima(0, valorPlantilla, c)) + (+ventas || 0);

export const pujaMaxima = (saldo, valorPlantilla, c) => Math.floor((+saldo || 0) + (cfg(c).pujaExtraPct / 100) * (+valorPlantilla || 0));

// Puja mínima al cierre: el valor que veía quien pujó (guardado en la puja) si es menor que el actual, para que una
// subida del valor entre la puja y las 17:00 no la anule. Lo guardado no puede bajar de un 90 % del valor actual.
export const MARGEN_VALOR_VISTO = 0.9;
export function pujaMinima(valorActual, valorVisto) {
  const visto = +valorVisto;
  if (!(visto > 0)) return valorActual;
  return Math.min(valorActual, Math.max(visto, valorActual * MARGEN_VALOR_VISTO));
}

function madrid(ts) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Madrid", year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23"
  }).formatToParts(new Date(ts)).map(p => [p.type, p.value]));
  const asUtc = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute, +parts.second);
  return { y: +parts.year, m: +parts.month, d: +parts.day, offset: asUtc - Math.floor(ts / 1000) * 1000 };
}

// Próximo cierre del mercado (17:00 en Madrid) después de ts.
export function proximoCierre(ts = Date.now(), hora = 17) {
  for (let add = 0; add < 3; add++) {
    const p = madrid(ts + add * 864e5);
    let t = Date.UTC(p.y, p.m - 1, p.d, hora, 0, 0) - p.offset;
    const real = madrid(t);
    t = Date.UTC(p.y, p.m - 1, p.d, hora, 0, 0) - real.offset;
    if (t > ts) return t;
  }
  return ts + 864e5;
}

// La liga hace sus ofertas por los jugadores en venta dos veces al día, como Mister: a las 5:00 y a las 17:00.
export const HORAS_OFERTA = [5, 17];
export const proximaTandaOfertas = (ts = Date.now()) => Math.min(...HORAS_OFERTA.map(h => proximoCierre(ts, h)));
export const ultimaTandaOfertas = (ts = Date.now()) => Math.max(...HORAS_OFERTA.map(h => proximoCierre(ts - 864e5, h)).filter(t => t <= ts));
