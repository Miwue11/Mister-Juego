// Cierre del mercado (17:00): adjudica las pujas, cobra las ventas a la liga y renueva los jugadores.
import { cfg, clausulaBaseDe, nuevoAjuste, pujaMaxima, pujaMinima, ventasAceptadas } from "../../../shared/reglas.js";
import { ofertasAcordadas } from "../acuerdos.mjs";
import { Caja, MERCADO_V, fmtM, log, now, plantillaDe, quitarDeAlineacion, valorDe, valorPlantilla } from "../base.mjs";
import { avisarFavoritos, avisarOfertas, tandaOfertas } from "./ofertas-liga.mjs";
import { escalonar, rellenar } from "./sorteo.mjs";

// Todas las pujas de un jugador (como Mister, se ven al cerrar el mercado), para el tablón.
const pujasDe = (pujas, id) => pujas.filter(x => x.playerId === id).map(x => ({ m: x.member, c: x.cantidad }));
const nombreDe = (s, id) => s.poolById[id]?.n || id;

async function leerPujas(db) {
  const docs = (await db.collection("juegoPujas").get()).docs;
  return docs.map(d => ({ ref: d.ref, ...d.data() })).sort((a, b) => b.cantidad - a.cantidad || a.ts - b.ts);
}

// Si la puja no cumple alguna condición, se anula (y se deja constancia sin nombres de miembros).
function pujaValida(x, p, item) {
  const { s, c, saldo } = x, m = p.member;
  if (!s.equipos[m] || item.vendedor === m) return false;
  // Si el dueño aceptó la oferta de la liga, solo le gana una puja mayor.
  if (item.vendedor && item.oferta?.estado === "aceptada" && p.cantidad <= item.oferta.cantidad) return false;
  if (plantillaDe(s, m).length >= c.maxPlantilla) { log(`Puja por ${p.playerId} anulada: plantilla llena`); return false; }
  // Saldo real al adjudicar: la foto del inicio más lo que el pujador haya movido fuera entre tanto (deriva),
  // para que una compra hecha justo en los segundos del cierre no le deje pagando de más (carrera R1).
  // También cuenta lo que ya ha aceptado vender a la liga (se cobra justo después de adjudicar): x.aceptadas[m].
  if (p.cantidad > pujaMaxima(saldo[m] + (x.drift[m] || 0) + (x.aceptadas[m] || 0), valorPlantilla(s, m), c)) { log(`Puja por ${p.playerId} anulada: no le llega al pujador`); return false; }
  if (p.cantidad < pujaMinima(valorDe(s, p.playerId), p.valorVisto)) { log(`Puja por ${p.playerId} anulada: por debajo de su valor`); return false; }
  return true;
}

async function registrarFichaje(x, p, item) {
  const { db, s, c, caja, pujas } = x, m = p.member, valor = valorDe(s, p.playerId);
  // Cobro, fichaje y borrado de las pujas de ese jugador van en el mismo lote: si la pasada se corta, el
  // reintento no vuelve a cobrar un fichaje ya hecho (sus pujas ya no existen y el jugador ya tiene dueño).
  await caja.asegurar(40);
  for (const y of pujas) if (y.playerId === p.playerId) await caja.op(b => b.delete(y.ref));
  x.vendidos.add(p.playerId);
  x.saldo[m] -= p.cantidad;
  const nombre = nombreDe(s, p.playerId);
  await caja.mov(m, -p.cantidad, `Fichaje de ${nombre}`, "fichaje");
  if (item.vendedor) {
    x.saldo[item.vendedor] += p.cantidad;
    await caja.mov(item.vendedor, p.cantidad, `Venta de ${nombre} a ${m}`, "venta");
    await quitarDeAlineacion(caja, s, item.vendedor, p.playerId);
  }
  const f = { id: p.playerId, dueno: m, compra: p.cantidad, fecha: now, clausulaBase: clausulaBaseDe(p.cantidad, valor, c),
    subidas: 0, invertido: 0, blindadoHasta: now + c.blindajeHoras * 36e5, cesion: null, origen: item.vendedor ? "venta" : "mercado" };
  s.fichajes[p.playerId] = f;
  // Un jugador del mercado no tiene dueño: si lo tiene, los datos de la pasada están viejos y el lote falla entero (sin pisar nada).
  await caja.op(b => (item.vendedor ? b.set(db.doc("juegoFichajes/" + p.playerId), f) : b.create(db.doc("juegoFichajes/" + p.playerId), f)));
  s.ajuste[p.playerId] = nuevoAjuste(s.ajuste[p.playerId], p.cantidad, valor);
  x.ventas.push({ id: p.playerId, nombre, comprador: m, vendedor: item.vendedor || null, cantidad: p.cantidad, pujas: pujas.filter(y => y.playerId === p.playerId).length });
  await caja.evento({ tipo: "fichaje", jugador: p.playerId, autor: m, otro: item.vendedor || null, cantidad: p.cantidad, pujas: pujasDe(pujas, p.playerId), desde: item.vendedor ? "jugador" : "mercado",
    texto: `${m} ficha a ${nombre} por ${fmtM(p.cantidad)}${item.vendedor ? ` (se lo vende ${item.vendedor})` : ""}`,
    titulo: "Fichaje", para: [m, ...(item.vendedor ? [item.vendedor] : [])], tab: "equipo" });
}

// Deriva del saldo de un pujador: cuánto ha cambiado su saldo de verdad (juegoSaldos, en vivo) respecto a la foto
// con la que empezó el cierre. Se mide una sola vez por miembro, antes de adjudicarle nada. Si no tiene documento
// de saldo, no se aplica deriva (se usa la foto tal cual).
async function ajustarSaldoVivo(x, m) {
  if (m in x.drift) return;
  const d = await x.db.doc("juegoSaldos/" + m).get();
  x.drift[m] = d.exists ? (+d.data().saldo || 0) - (x.saldo[m] ?? 0) : 0;
}

// Las pujas van de mayor a menor: la primera válida por jugador se lo lleva.
async function adjudicarPujas(x) {
  const enMercado = new Map(x.items.map(i => [i.id, i]));
  for (const p of x.pujas) {
    const item = enMercado.get(p.playerId);
    if (!item || x.vendidos.has(p.playerId)) continue;
    await ajustarSaldoVivo(x, p.member);
    if (!pujaValida(x, p, item)) continue;
    await registrarFichaje(x, p, item);
  }
  // Las pujas que no ganaron nada (las de los jugadores adjudicados ya se borraron con su fichaje).
  for (const p of x.pujas) if (!x.vendidos.has(p.playerId)) await x.caja.op(b => b.delete(p.ref));
}

// Ventas a la liga: ofertas aceptadas que nadie ha superado. Se cobran ahora, al cierre.
async function venderALaLiga(x) {
  const { db, s, caja, pujas } = x;
  for (const item of x.items) {
    if (!item.vendedor || x.vendidos.has(item.id) || item.oferta?.estado !== "aceptada") continue;
    const f = s.fichajes[item.id];
    if (!f || f.dueno !== item.vendedor || f.cesion) continue;
    const nombre = nombreDe(s, item.id);
    x.vendidos.add(item.id);
    await caja.mov(item.vendedor, item.oferta.cantidad, `Venta de ${nombre} a la liga`, "venta");
    await quitarDeAlineacion(caja, s, item.vendedor, item.id);
    await caja.op(b => b.delete(db.doc("juegoFichajes/" + item.id)));
    delete s.fichajes[item.id];
    await caja.evento({ tipo: "venta", jugador: item.id, autor: item.vendedor, cantidad: item.oferta.cantidad, pujas: pujasDe(pujas, item.id), a: "liga",
      texto: `${item.vendedor} vende a ${nombre} a la liga por ${fmtM(item.oferta.cantidad)}`, titulo: "Venta cerrada", para: [item.vendedor], tab: "equipo" });
    x.ventas.push({ id: item.id, nombre, comprador: null, vendedor: item.vendedor, cantidad: item.oferta.cantidad, pujas: 0, liga: true });
  }
}

// Los ajustes de valor se van suavizando un 10 % cada día, salvo los de jugadores vendidos hoy.
async function suavizarAjustes(x) {
  const { db, s, caja, ventas } = x;
  for (const id of Object.keys(s.ajuste)) if (!ventas.some(v => v.id === id)) s.ajuste[id] *= 0.9;
  for (const [id, a] of Object.entries(s.ajuste)) if (Math.abs(a) < 0.005) delete s.ajuste[id];
  await caja.op(b => b.set(db.doc("juego/valores"), { ajuste: s.ajuste, fecha: now }, { merge: true }));
  for (const v of ventas) if (s.ventas[v.id]) { await caja.op(b => b.delete(db.doc("juegoVentas/" + v.id))); delete s.ventas[v.id]; }
}

// Fuera los vendidos y los que ya cumplieron sus 48 h (los que pone un jugador siguen hasta que los quite);
// entran jugadores nuevos escalonados. Devuelve los que quedan y los nuevos.
async function renovarJugadores(x, cierre, cierre1, cierre2) {
  const { s, c, caja } = x;
  const tanda = tandaOfertas(s, x.items.filter(i => !x.vendidos.has(i.id) && (i.vendedor || i.hasta > cierre + 6e4)), c);
  const quedan = tanda.items;
  await avisarOfertas(caja, tanda.nuevas, s);
  const objetivo = c.tamMercado;
  const nuevos = escalonar(rellenar(s, quedan, c, cierre2, Math.max(0, objetivo - quedan.filter(i => !i.vendedor).length)), quedan, objetivo, cierre1, cierre2);
  return { quedan, nuevos, objetivo };
}

// «A», «A y B», «A, B y C».
const enLista = nombres => (nombres.length < 2 ? nombres.join("") : `${nombres.slice(0, -1).join(", ")} y ${nombres.at(-1)}`);

// A cada uno, en privado, los jugadores por los que pujó y no se ha llevado (aunque haya ganado otros).
async function avisarPujasPerdidas(x) {
  const { s, caja, pujas, ventas } = x;
  for (const m of new Set(pujas.map(p => p.member))) {
    const perdidas = pujas.filter(p => p.member === m && !ventas.some(v => v.id === p.playerId && v.comprador === m));
    if (!perdidas.length) continue;
    await caja.evento({ tipo: "aviso", publico: false, titulo: perdidas.length === 1 ? "Puja perdida" : "Pujas perdidas",
      texto: `No te has llevado a ${enLista(perdidas.map(p => nombreDe(s, p.playerId)))}`, para: [m], tab: "mercado" });
  }
}

async function avisarCierre(x, nuevos, quedan) {
  const { s, caja, db, pujas, ventas, items } = x;
  await caja.evento({ tipo: "cierre", texto: `Mercado cerrado: ${ventas.length} fichaje${ventas.length === 1 ? "" : "s"}. ${nuevos.length} jugadores nuevos`,
    titulo: "Mercado cerrado", para: [...s.miembros], tab: "mercado" });
  await avisarPujasPerdidas(x);
  await avisarFavoritos(caja, db, [...nuevos, ...quedan.filter(i => !items.some(v => v.id === i.id))], s);
}

// Contexto compartido por los pasos del cierre.
async function contextoCierre(db, s, caja) {
  // Primero las ofertas entre jugadores ya aceptadas; si alguno estaba en venta, sale del mercado.
  const traspasados = new Set(await ofertasAcordadas(db, s, caja));
  // Sale del mercado lo traspasado entre jugadores y lo que ya tiene dueño sin ser venta de un jugador (un cierre
  // anterior cortado a medias lo dejó fichado pero aún en la lista).
  s.mercado.items = (s.mercado.items || []).filter(i => !(i.vendedor && traspasados.has(String(i.id))) && (i.vendedor || !s.fichajes[String(i.id)]));
  const items = [...(s.mercado.items || [])];
  // Las ofertas entre jugadores ya se han cobrado arriba: aquí solo queda lo aceptado a la liga.
  const aceptadas = Object.fromEntries(Object.keys(s.equipos).map(m => [m, ventasAceptadas(m, items, [], s.fichajes)]));
  return { db, s, c: cfg(s.config), caja, pujas: await leerPujas(db), items, aceptadas,
    saldo: Object.fromEntries(Object.entries(s.equipos).map(([m, e]) => [m, +e.saldo || 0])), drift: {}, vendidos: new Set(), ventas: [] };
}

export async function cerrarMercado(db, s, cierre1, cierre2) {
  const cierre = s.mercado.cierre;
  const caja = new Caja(db);
  const x = await contextoCierre(db, s, caja);
  await adjudicarPujas(x);
  await venderALaLiga(x);
  const { quedan, nuevos, objetivo } = await renovarJugadores(x, cierre, cierre1, cierre2);
  await suavizarAjustes(x);
  await caja.op(b => b.set(db.doc("juego/mercado"), { items: [...quedan, ...nuevos], cierre: cierre1, ultimoCierre: { ts: cierre, ventas: x.ventas }, version: MERCADO_V, pretemporada: objetivo > x.c.tamMercado }));
  await avisarCierre(x, nuevos, quedan);
  await caja.flush();
  log(`Cierre de mercado: ${x.ventas.length} ventas, ${quedan.length} siguen, ${nuevos.length} nuevos`);
}
