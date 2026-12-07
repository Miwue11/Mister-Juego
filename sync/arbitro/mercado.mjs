// Mercado: sorteo de jugadores, cierre con pujas, ventas de jugadores, plantillas aleatorias y valores.
import {
  OPCIONES, cfg, parseFormacion, aplicarMezcla, pesosDe, usaNotas, ofertaMaquinaDe, ultimaTandaOfertas, completarOnce, clausulaBaseDe, estadoEquipos, mapaPuntos, nuevoAjuste, premiosJornada, proximoCierre,
  puntuar, pujaMaxima, sanearAlineacion, alineacionValida, opcionValida, plantillaAleatoria, resultadoVoto, valorJuego, CONFIG_INICIAL
} from "../../shared/reglas.js";
import { ofertasAcordadas } from "./acuerdos.mjs";
import { Caja, MERCADO_V, firstMatch, fmtM, log, now, plantillaDe, quitarDeAlineacion, valorDe, valorPlantilla } from "./base.mjs";

// Mercado equilibrado: cada día entran la mitad de los jugadores, con un reparto fijo por niveles
// (como mucho una estrella, y ninguna en los primeros días de la liga) y sin amontonar un puesto.
export const NIVELES = [
  { min: 15e6, max: Infinity, n: () => (diasLiga >= 3 && Math.random() < 0.4 ? 1 : 0) },
  { min: 8e6, max: 15e6, n: () => 2 },
  { min: 3e6, max: 8e6, n: () => 3 },
  { min: 0, max: 3e6, n: () => 99 }
];
export let diasLiga = 0;

export function sortear(lista, n, porPuesto, tope) {
  const bolsa = lista.map(p => ({ p, w: Math.sqrt(Math.max(p.v, 2e5)) * (1 + Math.max(0, p.pts) / 40) }));
  const out = [];
  while (out.length < n && bolsa.length) {
    const total = bolsa.reduce((a, b) => a + b.w, 0);
    let r = Math.random() * total, i = 0;
    while ((r -= bolsa[i].w) > 0 && i < bolsa.length - 1) i++;
    const { p } = bolsa.splice(i, 1)[0];
    if ((porPuesto[p.pos] || 0) >= tope[p.pos]) continue;
    porPuesto[p.pos] = (porPuesto[p.pos] || 0) + 1;
    out.push(p);
  }
  return out;
}

export function tanda(s, ocupados, cuantos) {
  const libres = s.pool.filter(p => !ocupados.has(p.id) && (p.pts > 0 || p.v >= 1e6));
  const porPuesto = {};
  // Tope por puesto proporcional al tamaño de la tanda (8 → 2 PT, 3 DF, 3 MC, 2 DL).
  const tope = { 1: Math.ceil(cuantos * 0.15) + 1, 2: Math.ceil(cuantos * 0.3) + 1, 3: Math.ceil(cuantos * 0.35) + 1, 4: Math.ceil(cuantos * 0.25) + 1 };
  const elegidos = [];
  for (const nivel of NIVELES) {
    const quedan = cuantos - elegidos.length;
    if (quedan <= 0) break;
    const n = Math.min(nivel.n(), quedan);
    elegidos.push(...sortear(libres.filter(p => p.v >= nivel.min && p.v < nivel.max && !elegidos.includes(p)), n, porPuesto, tope));
  }
  elegidos.forEach(p => ocupados.add(p.id));
  return elegidos;
}

export function rellenar(s, items, c, hasta, cuantos) {
  const ocupados = new Set([...Object.keys(s.fichajes), ...items.map(i => i.id)]);
  const faltan = cuantos ?? Math.max(0, cfg(c).tamMercado - items.filter(i => !i.vendedor).length);
  return tanda(s, ocupados, faltan).map(p => ({ id: p.id, desde: now, hasta, vendedor: null }));
}

// Rotación escalonada: cada jugador de la liga dura 48 h y cada cierre se va la mitad del mercado.
// Si tras un cierre (o tras una baja que vacía o llena el mercado de golpe) faltan jugadores que caduquen
// en el próximo cierre, parte de los nuevos se apuntan a ese cierre en vez de al siguiente, para que el
// mercado vuelva a renovarse a medias cada 24 h.
export function escalonar(nuevos, quedan, objetivo, cierre1, cierre2) {
  const mitad = Math.ceil(objetivo / 2);
  const yaEnCierre1 = quedan.filter(i => !i.vendedor && i.hasta && i.hasta <= cierre1 + 6e4).length;
  let faltan = Math.max(0, mitad - yaEnCierre1);
  return nuevos.map(i => (faltan-- > 0 ? { ...i, hasta: cierre1 } : { ...i, hasta: cierre2 }));
}

export function enPretemporada(s) {
  const desde = s.config.desdeJornada || 0, n = s.actual?.numero || 0;
  return n < desde || (n === desde && !(now >= firstMatch(s.actual)));
}
// Tamaño del mercado: el de las reglas de la liga (sin mercado doble en pretemporada).
export const objetivoMercado = (s, c) => c.tamMercado;

// Deuda máxima de cada uno (lo que puede quedar en negativo al subir cláusulas): el mismo % del valor de su
// plantilla que la puja máxima. Se guarda en juegoSaldos/{nombre}.limite para que lo comprueben las reglas.
export async function limitesDeuda(db, s) {
  const c = cfg(s.config);
  for (const [m, e] of Object.entries(s.equipos)) {
    const limite = Math.max(0, pujaMaxima(0, valorPlantilla(s, m), c));
    if (limite === e.limite) continue;
    await db.doc("juegoSaldos/" + m).set({ limite }, { merge: true });
    e.limite = limite;
  }
}

export async function mercado(db, s) {
  await limitesDeuda(db, s);
  diasLiga = (now - (s.config.creada || now)) / 864e5;
  // Mercado más pequeño (16, entran 8 al día), como LaLiga Fantasy; solo se cambia una vez.
  if (!s.config.mercadoV) { s.config.tamMercado = 16; s.config.mercadoV = 3; await db.doc("juego/config").set({ tamMercado: 16, mercadoV: 3 }, { merge: true }); }
  const c = cfg(s.config);
  const cierre1 = proximoCierre(now, c.cierreHora);
  const cierre2 = proximoCierre(cierre1 + 6e4, c.cierreHora);
  if (!s.pool.length) { log("Sin pool de jugadores todavía (lo escribe la app de cláusulas)"); return; }
  // Versión nueva del sorteo: si nadie ha pujado aún, se rehace el mercado.
  if (s.mercado && s.mercado.version !== MERCADO_V && (await db.collection("juegoPujas").limit(1).get()).empty) s.mercado = null;
  if (!s.mercado) {
    // Primer mercado: solo la mitad, para 48 h (se van en el segundo cierre). En el primer cierre entra la otra
    // mitad, también para 48 h; desde ahí cada cierre se va la mitad más vieja y entra otra mitad nueva.
    const items = rellenar(s, [], c, cierre2, Math.ceil(c.tamMercado / 2));
    await db.doc("juego/mercado").set({ items, cierre: cierre1, creado: now, version: MERCADO_V });
    log(`Mercado abierto con ${items.length} jugadores; cierra ${new Date(cierre1).toISOString()}`);
    return;
  }
  await ventasAlMercado(db, s);
  // Tanda de ofertas de la liga (5:00 y 17:00). La de las 17:00 se hace tras el cierre, más abajo.
  if (now < s.mercado.cierre) {
    const t = tandaOfertas(s, s.mercado.items || [], c);
    if (t.nuevas.length) {
      s.mercado.items = t.items;
      const caja = new Caja(db);
      await caja.op(b => b.update(db.doc("juego/mercado"), { items: t.items }));
      await avisarOfertas(caja, t.nuevas, s);
      await caja.flush();
      log(`Ofertas de la liga: ${t.nuevas.length}`);
    }
  }
  if (now < s.mercado.cierre) return;
  const cierre = s.mercado.cierre;
  const caja = new Caja(db);
  // Primero las ofertas entre jugadores ya aceptadas; si alguno estaba en venta, sale del mercado.
  const traspasados = new Set(await ofertasAcordadas(db, s, caja));
  s.mercado.items = (s.mercado.items || []).filter(i => !(i.vendedor && traspasados.has(String(i.id))));
  const pujasS = await db.collection("juegoPujas").get();
  const pujas = pujasS.docs.map(d => ({ ref: d.ref, ...d.data() }))
    .sort((a, b) => b.cantidad - a.cantidad || a.ts - b.ts);
  const items = [...(s.mercado.items || [])];
  const enMercado = new Map(items.map(i => [i.id, i]));
  const saldo = Object.fromEntries(Object.entries(s.equipos).map(([m, e]) => [m, +e.saldo || 0]));
  const vendidos = new Set();
  const ventas = [];
  // Para el tablón: todas las pujas de cada jugador (como Mister, se ven al cerrar el mercado).
  const pujasDe = id => pujas.filter(x => x.playerId === id).map(x => ({ m: x.member, c: x.cantidad }));
  for (const p of pujas) {
    const item = enMercado.get(p.playerId);
    if (!item || vendidos.has(p.playerId)) continue;
    const m = p.member, eq = s.equipos[m];
    if (!eq || item.vendedor === m) continue;
    // Si el dueño aceptó la oferta de la liga, solo le gana una puja mayor.
    if (item.vendedor && item.oferta?.estado === "aceptada" && p.cantidad <= item.oferta.cantidad) continue;
    const count = plantillaDe(s, m).length;
    const valor = valorDe(s, p.playerId);
    if (count >= c.maxPlantilla) { log(`Puja de ${m} por ${p.playerId} anulada: plantilla llena`); continue; }
    if (p.cantidad > pujaMaxima(saldo[m], valorPlantilla(s, m), c)) { log(`Puja por ${p.playerId} anulada: no le llega al pujador`); continue; }
    if (p.cantidad < valor) { log(`Puja por ${p.playerId} anulada: por debajo de su valor`); continue; }
    vendidos.add(p.playerId);
    saldo[m] -= p.cantidad;
    const nombre = s.poolById[p.playerId]?.n || p.playerId;
    await caja.mov(m, -p.cantidad, `Fichaje de ${nombre}`, "fichaje");
    if (item.vendedor) {
      saldo[item.vendedor] += p.cantidad;
      await caja.mov(item.vendedor, p.cantidad, `Venta de ${nombre} a ${m}`, "venta");
      await quitarDeAlineacion(caja, s, item.vendedor, p.playerId);
    }
    const f = { id: p.playerId, dueno: m, compra: p.cantidad, fecha: now, clausulaBase: clausulaBaseDe(p.cantidad, valor, c),
      subidas: 0, invertido: 0, blindadoHasta: now + c.blindajeHoras * 36e5, cesion: null, origen: item.vendedor ? "venta" : "mercado" };
    s.fichajes[p.playerId] = f;
    await caja.op(b => b.set(db.doc("juegoFichajes/" + p.playerId), f));
    s.ajuste[p.playerId] = nuevoAjuste(s.ajuste[p.playerId], p.cantidad, valor);
    ventas.push({ id: p.playerId, nombre, comprador: m, vendedor: item.vendedor || null, cantidad: p.cantidad, pujas: pujas.filter(x => x.playerId === p.playerId).length });
    await caja.evento({ tipo: "fichaje", jugador: p.playerId, autor: m, otro: item.vendedor || null, cantidad: p.cantidad, pujas: pujasDe(p.playerId), desde: item.vendedor ? "jugador" : "mercado",
      texto: `${m} ficha a ${nombre} por ${fmtM(p.cantidad)}${item.vendedor ? ` (se lo vende ${item.vendedor})` : ""}`,
      titulo: "Fichaje", para: [m, ...(item.vendedor ? [item.vendedor] : [])], tab: "equipo" });
  }
  for (const p of pujas) await caja.op(b => b.delete(p.ref));
  // Ventas a la liga: ofertas aceptadas que nadie ha superado. Se cobran ahora, al cierre.
  for (const item of items) {
    if (!item.vendedor || vendidos.has(item.id) || item.oferta?.estado !== "aceptada") continue;
    const f = s.fichajes[item.id];
    if (!f || f.dueno !== item.vendedor || f.cesion) continue;
    const nombre = s.poolById[item.id]?.n || item.id;
    vendidos.add(item.id);
    await caja.mov(item.vendedor, item.oferta.cantidad, `Venta de ${nombre} a la liga`, "venta");
    await quitarDeAlineacion(caja, s, item.vendedor, item.id);
    await caja.op(b => b.delete(db.doc("juegoFichajes/" + item.id)));
    delete s.fichajes[item.id];
    await caja.evento({ tipo: "venta", jugador: item.id, autor: item.vendedor, cantidad: item.oferta.cantidad, pujas: pujasDe(item.id), a: "liga",
      texto: `${item.vendedor} vende a ${nombre} a la liga por ${fmtM(item.oferta.cantidad)}`, titulo: "Venta cerrada", para: [item.vendedor], tab: "equipo" });
    ventas.push({ id: item.id, nombre, comprador: null, vendedor: item.vendedor, cantidad: item.oferta.cantidad, pujas: 0, liga: true });
  }
  // Fuera los vendidos y los que ya cumplieron sus 48 h; los que pone un jugador siguen hasta que los quite.
  const tanda = tandaOfertas(s, items.filter(i => !vendidos.has(i.id) && (i.vendedor || i.hasta > cierre + 6e4)), c);
  const quedan = tanda.items;
  await avisarOfertas(caja, tanda.nuevas, s);
  const objetivo = objetivoMercado(s, c);
  const nuevos = escalonar(rellenar(s, quedan, c, cierre2, Math.max(0, objetivo - quedan.filter(i => !i.vendedor).length)), quedan, objetivo, cierre1, cierre2);
  // Los ajustes de valor se van suavizando un 10 % cada día.
  for (const id of Object.keys(s.ajuste)) if (!ventas.some(v => v.id === id)) s.ajuste[id] *= 0.9;
  for (const [id, a] of Object.entries(s.ajuste)) if (Math.abs(a) < 0.005) delete s.ajuste[id];
  await caja.op(b => b.set(db.doc("juego/valores"), { ajuste: s.ajuste, fecha: now }, { merge: true }));
  for (const v of ventas) if (s.ventas[v.id]) { await caja.op(b => b.delete(db.doc("juegoVentas/" + v.id))); delete s.ventas[v.id]; }
  await caja.op(b => b.set(db.doc("juego/mercado"), { items: [...quedan, ...nuevos], cierre: cierre1, ultimoCierre: { ts: cierre, ventas }, version: MERCADO_V, pretemporada: objetivo > c.tamMercado }));
  const pierden = [...new Set(pujas.map(p => p.member))].filter(m => !ventas.some(v => v.comprador === m));
  await caja.evento({ tipo: "cierre", texto: `Mercado cerrado: ${ventas.length} fichaje${ventas.length === 1 ? "" : "s"}. ${nuevos.length} jugadores nuevos`,
    titulo: "Mercado cerrado", para: [...s.miembros], tab: "mercado", });
  if (pierden.length) await caja.evento({ tipo: "aviso", publico: false, texto: "No te has llevado ninguna de tus pujas", titulo: "Pujas perdidas", para: pierden, tab: "mercado" });
  await avisarFavoritos(caja, db, [...nuevos, ...quedan.filter(i => !items.some(v => v.id === i.id))], s);
  await caja.flush();
  log(`Cierre de mercado: ${ventas.length} ventas, ${quedan.length} siguen, ${nuevos.length} nuevos`);
}







// Los jugadores que cada uno pone en venta llegan en juegoVentas/{id} (el móvil no puede tocar el mercado).
// Aquí se pasan al mercado: solo si siguen siendo suyos; la respuesta a la oferta de la liga se copia si es posterior.
export async function ventasAlMercado(db, s) {
  const antes = JSON.stringify(s.mercado.items || []);
  const maquina = (s.mercado.items || []).filter(i => !i.vendedor);
  const previas = Object.fromEntries((s.mercado.items || []).filter(i => i.vendedor).map(i => [String(i.id), i]));
  const enMaquina = new Set(maquina.map(i => String(i.id)));
  const listas = [];
  for (const [id, v] of Object.entries(s.ventas)) {
    const f = s.fichajes[id];
    if (!f || f.dueno !== v.vendedor || f.cesion || enMaquina.has(id)) {
      await db.doc("juegoVentas/" + id).delete().catch(() => {});
      delete s.ventas[id];
      continue;
    }
    const prev = previas[id];
    const item = prev ? { ...prev } : { id: f.id ?? (isNaN(+id) ? id : +id), desde: Math.min(+v.desde || now, now), hasta: null, vendedor: v.vendedor };
    const r = v.respuesta;
    if (item.oferta && r && ["aceptada", "rechazada"].includes(r.estado) && (+r.ts || 0) >= (item.oferta.ts || 0) && item.oferta.estado === "pendiente") {
      item.oferta = { ...item.oferta, estado: r.estado, resuelta: Math.min(+r.ts || now, now) };
    }
    listas.push(item);
  }
  s.mercado.items = [...maquina, ...listas];
  if (JSON.stringify(s.mercado.items) !== antes) await db.doc("juego/mercado").update({ items: s.mercado.items });
}

// Plantillas aleatorias pedidas desde el móvil: el sorteo y el cobro los hace el árbitro.
export async function plantillas(db, s) {
  const c = cfg(s.config);
  for (const [m, e] of Object.entries(s.equipos)) {
    if (!e.pideAleatorio) continue;
    // Reelección por el arreglo del 1 dic: solo si sigue sin jugadores y con el saldo inicial intacto.
    if (e.reelegido && (Object.values(s.fichajes).some(f => f.dueno === m) || e.saldo !== c.saldoInicial)) {
      const caja = new Caja(db);
      await caja.op(b => b.update(db.doc("juegoEquipos/" + m), { pideAleatorio: false, inicio: "vacio" }));
      await caja.flush();
      e.pideAleatorio = false;
      log("Reelección rechazada: ya tenía jugadores o había gastado saldo");
      continue;
    }
    const ocupados = new Set([...Object.keys(s.fichajes), ...(s.mercado?.items || []).map(i => String(i.id))]);
    const r = plantillaAleatoria(s.pool, ocupados, id => valorDe(s, id), c.saldoInicial);
    const caja = new Caja(db);
    if (!r) {
      const libres = [1, 2, 3, 4].map(pos => s.pool.filter(p => +p.pos === pos && !ocupados.has(String(p.id))).length);
      console.warn(`Plantilla aleatoria imposible (libres por puesto PT/DF/MC/DL: ${libres.join("/")}, pool ${s.pool.length}): empieza vacío`);
      await caja.op(b => b.update(db.doc("juegoEquipos/" + m), { pideAleatorio: false, inicio: "vacio" }));
      await caja.evento({ tipo: "aviso", publico: false, titulo: "No se pudo rellenar tu equipo", texto: "No quedaban jugadores libres suficientes: empiezas con la plantilla vacía y todo tu saldo", para: [m], tab: "mercado" });
      await caja.flush(); continue;
    }
    for (const p of r.elegidos) {
      const v = valorDe(s, p.id);
      const f = { id: p.id, dueno: m, compra: v, fecha: now, clausulaBase: clausulaBaseDe(v, v, c), subidas: 0, invertido: 0, blindadoHasta: 0, cesion: null, origen: "inicial" };
      s.fichajes[String(p.id)] = f;
      await caja.op(b => b.set(db.doc("juegoFichajes/" + p.id), f));
    }
    await caja.op(b => b.update(db.doc("juegoEquipos/" + m), { pideAleatorio: false, inicio: "aleatorio", alineacion: r.alineacion }));
    await caja.mov(m, -r.total, `Plantilla aleatoria (${r.elegidos.length} jugadores)`, "inicio");
    await caja.evento({ tipo: "aviso", publico: false, titulo: "Plantilla lista", texto: `Ya tienes tus ${r.elegidos.length} jugadores`, para: [m], tab: "equipo" });
    await caja.flush();
    e.pideAleatorio = false;
    log(`Plantilla aleatoria para ${m}: ${r.elegidos.length} jugadores`);
  }
}

// Valor de cada jugador en esta liga, para que las reglas de la base de datos comprueben los precios.
export async function publicarValores(db, s) {
  const valor = Object.fromEntries(s.pool.map(p => [String(p.id), valorDe(s, p.id)]));
  if (JSON.stringify(valor) !== JSON.stringify(s.valores?.valor || {})) {
    await db.doc("juego/valores").set({ valor, valorFecha: now }, { merge: true });
    s.valores = { ...(s.valores || {}), valor };
  }
}

// Nueva oferta de la liga para cada jugador puesto en venta antes de la última tanda (5:00 o 17:00)
// que aún no tenga oferta de esa tanda. Las aceptadas se respetan hasta que se cobran al cierre.
export function tandaOfertas(s, items, c) {
  const tanda = ultimaTandaOfertas(now);
  const nuevas = [];
  const out = items.map(i => {
    if (!i.vendedor || (i.desde || 0) >= tanda) return i;
    if (i.oferta && (i.oferta.estado === "aceptada" || i.oferta.ts >= tanda)) return i;
    const oferta = { cantidad: ofertaMaquinaDe(valorDe(s, i.id), c.ofertaMaquina), ts: now, estado: "pendiente" };
    nuevas.push({ id: i.id, vendedor: i.vendedor, cantidad: oferta.cantidad });
    return { ...i, oferta };
  });
  return { items: out, nuevas };
}

export async function avisarOfertas(caja, nuevas, s) {
  const nombreDe = id => s.poolById[id]?.n || id;
  const por = {};
  for (const o of nuevas) (por[o.vendedor] ||= []).push(o);
  for (const [m, os] of Object.entries(por)) {
    await caja.evento({ tipo: "aviso", publico: false, titulo: os.length === 1 ? "Oferta recibida" : `${os.length} ofertas recibidas`,
      texto: os.length === 1 ? `La liga ofrece ${fmtM(os[0].cantidad)} por ${nombreDe(os[0].id)}` : `La liga ha hecho ofertas por ${os.length} de tus jugadores en venta`,
      para: [m], tab: "mercado" });
  }
}

// A cada miembro, un aviso privado por cada favorito suyo que acaba de entrar al mercado (de la rotación o
// puesto a la venta por otro miembro).
async function avisarFavoritos(caja, db, entran, s) {
  if (!entran.length) return;
  const nombre = id => s.poolById[id]?.n || "Un jugador";
  for (const d of (await db.collection("juegoFavoritos").get()).docs) {
    const favs = new Set((d.data().ids || []).map(String));
    const suyos = entran.filter(i => favs.has(String(i.id)) && i.vendedor !== d.id);
    if (!suyos.length) continue;
    const texto = suyos.length === 1 ? `${nombre(suyos[0].id)} ha salido al mercado` : `${suyos.length} de tus favoritos han salido al mercado: ${suyos.map(i => nombre(i.id)).join(", ")}`;
    await caja.evento({ tipo: "aviso", publico: false, texto, titulo: "Favorito en el mercado", para: [d.id], tab: "mercado" });
  }
}

