// Cálculos que el proveedor del juego hace con lo que lee de la base de datos. Funciones puras: reciben
// los datos y devuelven el resultado, sin leer ni escribir nada.
import { clausulaDe } from "../../shared/reglas.js";

// Jugadores de un miembro (los suyos y los que tiene cedidos) con valor, cláusula y quién cede a quién.
export function plantillaDeMiembro(m, fichajes, porId, valorDe, c) {
  return Object.values(fichajes).filter(f => f.dueno === m || f.cesion?.a === m).map(f => ({
    ...porId[f.id], ...f, id: f.id, valor: valorDe(f.id), clausula: clausulaDe(f, valorDe(f.id), c),
    cedidoA: f.cesion?.a || null, cedidoPor: f.cesion?.a === m ? f.dueno : null
  }));
}

// Valor de mercado de los jugadores en propiedad de un miembro (sin los que tiene cedidos).
export const valorPlantillaDe = (m, fichajes, valorDe) =>
  Object.values(fichajes).filter(f => f.dueno === m).reduce((a, f) => a + valorDe(f.id), 0);

// Puntos de cada miembro en las jornadas anteriores a la actual que aún no se han cerrado (esperan notas o un aplazado):
// el árbitro los suma al total de la temporada al cerrarlas. Devuelve { numeros, puntos: { miembro: puntos } }.
export function pendientesDeCierre(abiertasRows, actual) {
  const previas = (abiertasRows || []).filter(d => !d.cerrada && d.puntos && +d.id < (actual || 0)).sort((a, b) => a.id - b.id);
  const puntos = {};
  for (const d of previas) for (const [m, p] of Object.entries(d.puntos)) puntos[m] = (puntos[m] || 0) + p;
  return { numeros: previas.map(d => +d.id), puntos };
}

// Mercado tal y como lo verás en unos minutos: tus ventas pedidas (juegoVentas) ya aparecen, las que has
// quitado desaparecen y tu respuesta a la oferta de la liga se ve al momento.
export function mercadoVisto(mercado, ventasRows, fichajes) {
  if (!mercado) return mercado;
  const ventas = Object.fromEntries((ventasRows || []).map(v => [String(v.id), v]));
  const items = (mercado.items || []).filter(i => !i.vendedor || ventas[String(i.id)]?.vendedor === i.vendedor).map(i => {
    const r = i.vendedor && ventas[String(i.id)]?.respuesta;
    return r && i.oferta?.estado === "pendiente" && r.ts >= (i.oferta.ts || 0) ? { ...i, oferta: { ...i.oferta, estado: r.estado } } : i;
  });
  const ya = new Set(items.map(i => String(i.id)));
  for (const v of ventasRows || []) if (!ya.has(String(v.id)) && fichajes[v.id]?.dueno === v.vendedor) items.push({ id: fichajes[v.id].id ?? v.id, desde: v.desde, hasta: null, vendedor: v.vendedor, pendiente: true });
  return { ...mercado, items };
}

// Cuántas ofertas esperan tu respuesta: de otros miembros, cesiones y ofertas de la liga por tus ventas.
export function ofertasPendientesPara(me, ofertas, cesiones, items) {
  if (!me) return 0;
  const deMiembros = [...(ofertas || []), ...(cesiones || [])].filter(o => o.estado === "pendiente" && o.a === me).length;
  return deMiembros + (items || []).filter(i => i.vendedor === me && i.oferta?.estado === "pendiente").length;
}

// Saldo futuro (como Mister): lo que tendrás al cierre si se cumplen tus pujas y las ventas aceptadas.
export function saldoFuturo(me, saldo, pujas, items) {
  const pujado = (pujas || []).filter(p => p.member === me).reduce((a, p) => a + p.cantidad, 0);
  const vendido = (items || []).filter(i => i.vendedor === me && i.oferta?.estado === "aceptada").reduce((a, i) => a + i.oferta.cantidad, 0);
  return (saldo || 0) - pujado + vendido;
}

// Próximo rival de cada equipo de LaLiga en la jornada: { idEquipo: { rival, casa, ts, estado } }.
export const rivalesDe = (partidos = []) => Object.fromEntries((partidos || []).flatMap(m => [
  [m.local, { rival: m.visitante, casa: true, ts: m.ts, estado: m.estado }],
  [m.visitante, { rival: m.local, casa: false, ts: m.ts, estado: m.estado }]
]));
