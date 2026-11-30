// Árbitro del juego: se ejecuta cada 10 minutos (arbitro.yml) con la cuenta de servicio de Firebase.
// Cierra el mercado a las 17:00, fija las alineaciones al empezar la jornada, puntúa, paga premios,
// cobra salarios, termina cesiones y cierra votaciones. Lee de Mister solo lo que ya copia la app
// de cláusulas (pool/actual y jornadas/{n}); no necesita la sesión de Mister.
import admin from "firebase-admin";
import { initDb } from "./lib/firebase.mjs";
import { avisarEventos } from "./lib/avisos.mjs";
import { actualizarNotas } from "./notas.mjs";
import {
  MIEMBROS, OPCIONES, cfg, parseFormacion, aplicarMezcla, pesosDe, usaNotas, ofertaMaquinaDe, ultimaTandaOfertas, completarOnce, clausulaBaseDe, estadoEquipos, mapaPuntos, nuevoAjuste, premiosJornada, proximoCierre,
  puntuar, pujaMaxima, sanearAlineacion, alineacionValida, opcionValida, plantillaAleatoria, resultadoVoto, valorJuego, CONFIG_INICIAL
} from "../shared/reglas.js";

const FV = admin.firestore.FieldValue;
const MERCADO_V = 3;
const now = Date.now();
const log = (...a) => console.log(...a);


// El saldo antes iba dentro del equipo (y lo podía leer cualquiera de la liga). Ahora va en
// juegoSaldos/{nombre}, que solo lee su dueño. Si queda saldo en un equipo, se pasa allí.
async function pasarSaldos(db) {
  for (const d of (await db.collection("juegoEquipos").get()).docs) {
    if (!("saldo" in d.data())) continue;
    await db.raiz.runTransaction(async t => {
      const e = await t.get(d.ref);
      if (!e.exists || !("saldo" in e.data())) return;
      const sr = db.doc("juegoSaldos/" + d.id);
      const sv = await t.get(sr);
      t.set(sr, { saldo: (sv.exists ? +sv.data().saldo || 0 : 0) + (+e.data().saldo || 0) }, { merge: true });
      t.update(d.ref, { saldo: FV.delete() });
    });
    log("Un saldo pasado a privado");
  }
}

async function load(db) {
  await pasarSaldos(db);
  const saldosS = await db.collection("juegoSaldos").get();
  const saldos = Object.fromEntries(saldosS.docs.map(d => [d.id, +d.data().saldo || 0]));
  const [configS, poolS, mercadoS, valoresS, equiposS, fichajesS, actualS] = await Promise.all([
    db.doc("juego/config").get(), db.doc("pool/actual").get(), db.doc("juego/mercado").get(), db.doc("juego/valores").get(),
    db.collection("juegoEquipos").get(), db.collection("juegoFichajes").get(), db.doc("jornada/actual").get()
  ]);
  const ventasS = await db.collection("juegoVentas").get();
  const pool = poolS.exists ? poolS.data().jugadores || [] : [];
  return {
    config: configS.exists ? configS.data() : null,
    pool, poolById: Object.fromEntries(pool.map(p => [p.id, p])),
    mercado: mercadoS.exists ? mercadoS.data() : null,
    ajuste: valoresS.exists ? valoresS.data().ajuste || {} : {},
    valores: valoresS.exists ? valoresS.data() : {},
    equipos: Object.fromEntries(equiposS.docs.map(d => [d.id, { ...d.data(), saldo: saldos[d.id] ?? 0 }])),
    fichajes: Object.fromEntries(fichajesS.docs.map(d => [d.id, d.data()])),
    actual: actualS.exists ? actualS.data() : null,
    ventas: Object.fromEntries(ventasS.docs.map(d => [d.id, d.data()]))
  };
}

const firstMatch = j => Math.min(...(j?.partidos || []).map(p => p.ts).filter(Boolean));

const fmtM = n => `${(n / 1e6).toLocaleString("es-ES", { maximumFractionDigits: 2 })} M`;

class Caja {
  constructor(db) { this.db = db; this.batch = db.batch(); this.n = 0; }
  async flush() { if (this.n) await this.batch.commit(); this.batch = this.db.batch(); this.n = 0; }
  async op(fn) { fn(this.batch); if (++this.n >= 400) await this.flush(); }
  mov(member, cantidad, concepto, tipo) {
    return this.op(b => {
      b.set(this.db.collection("juegoMovs").doc(), { member, cantidad: Math.round(cantidad), concepto, tipo, ts: now });
      b.set(this.db.doc("juegoSaldos/" + member), { saldo: FV.increment(Math.round(cantidad)) }, { merge: true });
    });
  }
  // Evento para el muro y, si lleva título, aviso al móvil de los de "para" (todos menos el autor si no se dice).
  evento(e) {
    return this.op(b => b.set(this.db.collection("juegoEventos").doc(), { publico: true, avisado: false, ts: now, ...e }));
  }
}

// ---------- Inicio ----------
// La liga espera a que alguien pulse «Jugar» en la app (estado "arrancar"). Entonces se borra todo
// lo anterior y empieza de cero. Las pruebas de antes de existir este paso también se borran.
const COLECCIONES = ["juegoEquipos", "juegoFichajes", "juegoPujas", "juegoMovs", "juegoJornadas", "juegoEventos", "juegoOfertas", "juegoCesiones", "juegoPropuestas", "juegoOps", "juegoVentas", "juegoSaldos"];

async function vaciar(db) {
  for (const c of COLECCIONES) {
    for (;;) {
      const docs = (await db.collection(c).limit(400).get()).docs;
      if (!docs.length) break;
      const b = db.batch(); docs.forEach(d => b.delete(d.ref)); await b.commit();
    }
  }
  await Promise.all(["juego/mercado", "juego/valores", "juego/arbitro"].map(p => db.doc(p).delete().catch(() => {})));
}

async function iniciar(db, s) {
  const estado = s.config?.estado;
  if (estado === "activa") return true;
  if (estado === "arrancar") {
    await vaciar(db);
    const n = s.actual?.numero || 1;
    const empezada = now >= firstMatch(s.actual);
    const opciones = Object.fromEntries(Object.entries(s.config.opciones || {}).map(([k, v]) => [k, k === "puntuacion" ? v : opcionValida(k, v)]).filter(([, v]) => v !== null && v !== undefined));
    s.config = { ...CONFIG_INICIAL, ...opciones, estado: "activa", creada: now, desdeJornada: empezada ? n + 1 : n, mercadoV: 3, arrancadaPor: s.config.arrancadaPor || null };
    await db.doc("juego/config").set(s.config);
    s.mercado = null; s.ajuste = {}; s.equipos = {}; s.fichajes = {}; s.ventas = {};
    await db.collection("juegoEventos").add({ tipo: "inicio", publico: true, avisado: false, ts: now, para: [...s.miembros], titulo: "¡Arranca la liga!", texto: `Empieza la liga. Puntúa desde la jornada ${s.config.desdeJornada}`, tab: "mercado" });
    log(`Liga arrancada: puntúa desde la jornada ${s.config.desdeJornada}`);
    return true;
  }
  return false;
}

// ---------- Mercado ----------
const valorDe = (s, id) => valorJuego(s.poolById[id]?.v, s.ajuste[id]);
const plantillaDe = (s, m) => Object.entries(s.fichajes).filter(([, f]) => f.dueno === m).map(([id]) => id);
const valorPlantilla = (s, m) => plantillaDe(s, m).reduce((a, id) => a + valorDe(s, id), 0);

// Mercado equilibrado: cada día entran la mitad de los jugadores, con un reparto fijo por niveles
// (como mucho una estrella, y ninguna en los primeros días de la liga) y sin amontonar un puesto.
const NIVELES = [
  { min: 15e6, max: Infinity, n: () => (diasLiga >= 3 && Math.random() < 0.4 ? 1 : 0) },
  { min: 8e6, max: 15e6, n: () => 2 },
  { min: 3e6, max: 8e6, n: () => 3 },
  { min: 0, max: 3e6, n: () => 99 }
];
let diasLiga = 0;

function sortear(lista, n, porPuesto, tope) {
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

function tanda(s, ocupados, cuantos) {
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

function rellenar(s, items, c, hasta, cuantos) {
  const ocupados = new Set([...Object.keys(s.fichajes), ...items.map(i => i.id)]);
  const faltan = cuantos ?? Math.max(0, cfg(c).tamMercado - items.filter(i => !i.vendedor).length);
  return tanda(s, ocupados, faltan).map(p => ({ id: p.id, desde: now, hasta, vendedor: null }));
}

function enPretemporada(s) {
  const desde = s.config.desdeJornada || 0, n = s.actual?.numero || 0;
  return n < desde || (n === desde && !(now >= firstMatch(s.actual)));
}
const objetivoMercado = (s, c) => (enPretemporada(s) ? c.tamMercado * 2 : c.tamMercado);

async function mercado(db, s) {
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
    // Primer mercado: la mitad se va en el primer cierre y la otra mitad en el siguiente, así se escalonan.
    const mitad = Math.ceil(c.tamMercado / 2);
    const primera = rellenar(s, [], c, cierre1, mitad);
    const items = [...primera, ...rellenar(s, primera, c, cierre2, c.tamMercado - mitad)];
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
  if (now < s.mercado.cierre) {
    // Pretemporada (hasta que empieza la primera jornada que puntúa): mercado doble para que dé tiempo a montar el once.
    const objetivo = objetivoMercado(s, c);
    const actuales = (s.mercado.items || []).filter(i => !i.vendedor).length;
    if (actuales < objetivo) {
      const extra = rellenar(s, s.mercado.items, c, cierre2, objetivo - actuales);
      await db.doc("juego/mercado").update({ items: [...s.mercado.items, ...extra], pretemporada: true });
      log(`Pretemporada: +${extra.length} jugadores en el mercado`);
    }
    return;
  }

  const cierre = s.mercado.cierre;
  const caja = new Caja(db);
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
    if (p.cantidad < Math.min(valor, s.poolById[p.playerId]?.v || valor) * 0.9) continue;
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
  const nuevos = rellenar(s, quedan, c, cierre2, Math.max(0, objetivo - quedan.filter(i => !i.vendedor).length));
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
  await caja.flush();
  log(`Cierre de mercado: ${ventas.length} ventas, ${quedan.length} siguen, ${nuevos.length} nuevos`);
}

// Los jugadores que cada uno pone en venta llegan en juegoVentas/{id} (el móvil no puede tocar el mercado).
// Aquí se pasan al mercado: solo si siguen siendo suyos; la respuesta a la oferta de la liga se copia si es posterior.
async function ventasAlMercado(db, s) {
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
async function plantillas(db, s) {
  const c = cfg(s.config);
  for (const [m, e] of Object.entries(s.equipos)) {
    if (!e.pideAleatorio) continue;
    const ocupados = new Set([...Object.keys(s.fichajes), ...(s.mercado?.items || []).map(i => String(i.id))]);
    const r = plantillaAleatoria(s.pool, ocupados, id => valorDe(s, id), c.saldoInicial);
    const caja = new Caja(db);
    if (!r) { await caja.op(b => b.update(db.doc("juegoEquipos/" + m), { pideAleatorio: false, inicio: "vacio" })); await caja.flush(); continue; }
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
async function publicarValores(db, s) {
  const valor = Object.fromEntries(s.pool.map(p => [String(p.id), valorDe(s, p.id)]));
  if (JSON.stringify(valor) !== JSON.stringify(s.valores?.valor || {})) {
    await db.doc("juego/valores").set({ valor, valorFecha: now }, { merge: true });
    s.valores = { ...(s.valores || {}), valor };
  }
}

// Nueva oferta de la liga para cada jugador puesto en venta antes de la última tanda (5:00 o 17:00)
// que aún no tenga oferta de esa tanda. Las aceptadas se respetan hasta que se cobran al cierre.
function tandaOfertas(s, items, c) {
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

async function avisarOfertas(caja, nuevas, s) {
  const nombreDe = id => s.poolById[id]?.n || id;
  const por = {};
  for (const o of nuevas) (por[o.vendedor] ||= []).push(o);
  for (const [m, os] of Object.entries(por)) {
    await caja.evento({ tipo: "aviso", publico: false, titulo: os.length === 1 ? "Oferta recibida" : `${os.length} ofertas recibidas`,
      texto: os.length === 1 ? `La liga ofrece ${fmtM(os[0].cantidad)} por ${nombreDe(os[0].id)}` : `La liga ha hecho ofertas por ${os.length} de tus jugadores en venta`,
      para: [m], tab: "mercado" });
  }
}

async function quitarDeAlineacion(caja, s, m, id) {
  const al = s.equipos[m]?.alineacion;
  if (!al) return;
  const limpia = { ...al, titulares: (al.titulares || []).filter(x => x !== id), banquillo: (al.banquillo || []).filter(x => x !== id), capitan: al.capitan === id ? null : al.capitan };
  s.equipos[m].alineacion = limpia;
  await caja.op(b => b.set(caja.db.doc("juegoEquipos/" + m), { alineacion: limpia }, { merge: true }));
}

// ---------- Cesiones ----------
async function cesiones(db, s) {
  const caja = new Caja(db);
  for (const [id, f] of Object.entries(s.fichajes)) {
    if (!f.cesion || f.cesion.hasta > now) continue;
    await quitarDeAlineacion(caja, s, f.cesion.a, id);
    await caja.op(b => b.update(db.doc("juegoFichajes/" + id), { cesion: null }));
    log(`Fin de la cesión de ${id} a ${f.cesion.a}`);
    f.cesion = null;
  }
  await caja.flush();
}

// ---------- Jornada ----------
function disponibles(s, m) {
  return Object.entries(s.fichajes)
    .filter(([, f]) => (f.dueno === m && !f.cesion) || (f.cesion?.a === m && f.cesion.hasta > now))
    .map(([id]) => id);
}

// Saldo: hay que estar en positivo 1 h antes del primer partido. Se avisa 3 h antes a quien esté en negativo
// y a la hora justa se apunta quién empieza en negativo (esa jornada puntúa 0).
async function chequeoSaldo(db, s) {
  if (!cfg(s.config).negativoCero) return; // la liga ha quitado esta regla
  const j = s.actual, n = j?.numero;
  if (!n || n < (s.config.desdeJornada || 0)) return;
  const inicio = firstMatch(j);
  if (!(now >= inicio - 3 * 36e5) || now >= inicio) return;
  const ref = db.doc("juegoJornadas/" + n);
  const jj = (await ref.get()).data() || {};
  const negativos = Object.entries(s.equipos).filter(([, e]) => e.inicio && (+e.saldo || 0) < 0).map(([m]) => m);
  const hora = new Date(inicio - 36e5).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Madrid" });
  if (!jj.avisoNegativo && now < inicio - 36e5) {
    await ref.set({ numero: n, avisoNegativo: now }, { merge: true });
    if (negativos.length) await db.collection("juegoEventos").add({ tipo: "aviso", publico: false, avisado: false, ts: now, para: negativos,
      titulo: "Estás en negativo", texto: `Ponte en positivo antes de las ${hora} o la jornada ${n} puntuarás 0`, tab: "equipo" });
  }
  if (!jj.negativos && now >= inicio - 36e5) {
    await ref.set({ numero: n, inicio, negativos: Object.fromEntries(negativos.map(m => [m, true])), chequeo: now }, { merge: true });
    if (negativos.length) await db.collection("juegoEventos").add({ tipo: "aviso", publico: false, avisado: false, ts: now, para: negativos,
      titulo: "Jornada en negativo", texto: `Empiezas la jornada ${n} en negativo: puntúas 0`, tab: "jornada" });
    log(`Jornada ${n}: chequeo de saldo hecho (${negativos.length} en negativo)`);
  }
}

// ---------- Recordatorios (para el que entra poco) ----------
// 24 h y 2 h antes del primer partido: aviso con lo que le falta a tu once. Y en cuanto un titular
// tuyo aparece lesionado en Mister, aviso una vez por jugador y jornada.
function problemasOnce(s, m, c) {
  const e = s.equipos[m], al = e?.alineacion || {};
  const mios = new Set(disponibles(s, m));
  const tit = (al.titulares || []).filter(id => mios.has(id));
  const need = parseFormacion(al.formacion);
  const huecos = Math.max(0, Object.values(need).reduce((a, b) => a + b, 0) - tit.length);
  const lesionados = tit.filter(id => s.poolById[id]?.les);
  const sinCapitan = c.capitan && !c.capitanAuto && !tit.includes(al.capitan);
  return { huecos, lesionados, sinCapitan };
}

function textoProblemas(s, p, c) {
  const partes = [];
  if (p.huecos) partes.push(`${p.huecos} hueco${p.huecos === 1 ? "" : "s"}${c.onceAuto ? " (se rellenarán solos)" : " (−4 cada uno)"}`);
  if (p.lesionados.length) partes.push(`lesionado${p.lesionados.length === 1 ? "" : "s"}: ${p.lesionados.map(id => s.poolById[id]?.n || id).join(", ")}`);
  if (p.sinCapitan) partes.push("sin capitán");
  return partes.join(" · ");
}

async function recordatorios(db, s) {
  const j = s.actual, n = j?.numero;
  if (!n || n < (s.config.desdeJornada || 0)) return;
  const inicio = firstMatch(j);
  if (!Number.isFinite(inicio) || now >= inicio || now < inicio - 4 * 864e5) return;
  const c = cfg(s.config);
  const ref = db.doc("juegoJornadas/" + n);
  const jj = (await ref.get()).data() || {};
  const miembros = Object.entries(s.equipos).filter(([, e]) => e.inicio).map(([m]) => m);
  const cuando = new Date(inicio).toLocaleString("es-ES", { weekday: "long", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Madrid" });
  const caja = new Caja(db);
  const cambios = {};
  const recordar = async (clave, titulo, cabecera) => {
    cambios[clave] = now;
    for (const m of miembros) {
      const t = textoProblemas(s, problemasOnce(s, m, c), c);
      await caja.evento({ tipo: "aviso", publico: false, titulo, texto: t ? `${cabecera} Ojo: ${t}.` : `${cabecera} Tu once está listo.`, para: [m], tab: "equipo" });
    }
  };
  if (!jj.recordado24 && now >= inicio - 24 * 36e5 && now < inicio - 3 * 36e5) await recordar("recordado24", `Jornada ${n} mañana`, `Empieza el ${cuando}.`);
  if (!jj.recordado2 && now >= inicio - 2 * 36e5) await recordar("recordado2", `Jornada ${n} en 2 h`, "Se cierra tu once al empezar el primer partido.");
  // Lesionados nuevos en tu once.
  const avisados = jj.lesAvisados || {};
  let nuevos = false;
  for (const m of miembros) {
    const p = problemasOnce(s, m, c);
    const ya = new Set(avisados[m] || []);
    const recientes = p.lesionados.filter(id => !ya.has(id));
    if (!recientes.length) continue;
    avisados[m] = [...ya, ...recientes];
    nuevos = true;
    await caja.evento({ tipo: "aviso", publico: false, titulo: "Lesionado en tu once",
      texto: `${recientes.map(id => `${s.poolById[id]?.n || id} (${s.poolById[id]?.les})`).join(", ")}. Toca para cambiarlo.`, para: [m], tab: "equipo" });
  }
  if (nuevos) cambios.lesAvisados = avisados;
  if (Object.keys(cambios).length) {
    await caja.op(b => b.set(ref, { numero: n, ...cambios }, { merge: true }));
    await caja.flush();
    log(`Jornada ${n}: recordatorios ${Object.keys(cambios).join(", ")}`);
  }
}

async function fijarAlineaciones(db, s) {
  const j = s.actual;
  const n = j?.numero;
  if (!n || n < (s.config.desdeJornada || 0)) return;
  const inicio = firstMatch(j);
  if (!(now >= inicio)) return;
  const ref = db.doc("juegoJornadas/" + n);
  const snap = await ref.get();
  if (snap.exists && snap.data().alineaciones) return;
  const negativos = snap.exists ? snap.data().negativos : null;
  const alineaciones = {};
  const c = cfg(s.config);
  const caja = new Caja(db);
  for (const [m, e] of Object.entries(s.equipos)) {
    if (!e.inicio) continue;
    const libres = new Set(disponibles(s, m));
    let al = e.alineacion || {};
    al = sanearAlineacion(al, [...libres], id => s.poolById[id]?.pos || 0);
    // Once de seguridad y capitán automático (opciones de la liga).
    if (c.onceAuto || c.capitanAuto) {
      const r = completarOnce(c.onceAuto ? al : { ...al, formacion: al.formacion }, c.onceAuto ? [...libres] : [], s.poolById, { capitanAuto: c.capitanAuto, conCapitan: c.capitan });
      if (r.puestos.length || r.capitanPuesto) {
        al = r.al;
        const nombres = r.puestos.map(id => s.poolById[id]?.n || id);
        const partes = [nombres.length ? `hemos puesto a ${nombres.join(", ")} en tus huecos` : "", r.capitanPuesto ? `capitán: ${s.poolById[al.capitan]?.n || "el de mejor media"}` : ""].filter(Boolean);
        await caja.evento({ tipo: "aviso", publico: false, titulo: "Once completado", texto: `Jornada ${n}: ${partes.join(" · ")}`, para: [m], tab: "jornada" });
      }
    }
    const titulares = al.titulares;
    const banquillo = al.banquillo.filter(id => !titulares.includes(id));
    const posiciones = Object.fromEntries([...libres].map(id => [id, s.poolById[id]?.pos || 0]));
    alineaciones[m] = {
      formacion: al.formacion || "4-4-2", titulares, banquillo, capitan: titulares.includes(al.capitan) ? al.capitan : null,
      posiciones, equipos: Object.fromEntries([...libres].map(id => [id, s.poolById[id]?.eq || 0])), plantilla: [...libres], cero: c.negativoCero && (negativos ? !!negativos[m] : (+e.saldo || 0) < 0), valor: [...libres].reduce((a, id) => a + valorDe(s, id), 0)
    };
  }
  // «fijas» es la copia que nadie puede tocar: con ella se comprueba el cambio del comodín al puntuar.
  await ref.set({ numero: n, inicio, alineaciones, fijas: alineaciones, creada: now, cerrada: false }, { merge: true });
  await caja.flush();
  log(`Jornada ${n}: alineaciones fijadas (${Object.keys(alineaciones).length} equipos)`);
}

async function puntuarJornadas(db, s) {
  const abiertas = (await db.collection("juegoJornadas").where("cerrada", "==", false).get()).docs;
  const caja = new Caja(db);
  for (const d of abiertas) {
    const jj = d.data();
    const mister = await db.doc("jornadas/" + jj.numero).get();
    if (!mister.exists) continue;
    const mj = mister.data();
    const pesos = pesosDe(s.config);
    const conNotas = usaNotas(pesos);
    const notasDoc = conNotas ? (await db.doc("notas/j" + jj.numero).get()).data() : null;
    const pts = aplicarMezcla(mapaPuntos(mj.partidos), notasDoc?.jugadores || {}, pesos);
    const estados = estadoEquipos(mj.partidos);
    const idealIds = new Set((mj.ideal?.jugadores || []).map(p => p.id));
    const puntos = {}, enIdeal = {}, valor = {}, detalle = {};
    for (const [m, al0] of Object.entries(jj.fijas || jj.alineaciones || {})) {
      const al = alineacionValida(jj.alineaciones?.[m], jj.fijas?.[m] || al0);
      const r = puntuar(al, pts, { capitan: cfg(s.config).capitan, suplentes: cfg(s.config).suplentes, estados });
      puntos[m] = al.cero ? 0 : r.total;
      detalle[m] = r.detalle;
      enIdeal[m] = r.detalle.filter(x => idealIds.has(x.quien) && pts[x.quien]?.jugado).length;
      valor[m] = al.valor || 0;
    }
    let acabada = (mj.partidos || []).length > 0 && (mj.partidos || []).every(p => p.estado === "played") && (mj.estado === "finished" || mj.cerrada || mj.premios);
    // Con cronistas en la mezcla, se espera a que publiquen (o a 3 días del último partido).
    if (acabada && conNotas && !notasDoc?.completa) {
      const ultimo = Math.max(...mj.partidos.map(p => p.ts || 0));
      if (now - ultimo < 3 * 864e5) acabada = false;
    }
    if (!acabada) {
      await caja.op(b => b.set(d.ref, { puntos, detalle, cerrada: false, actualizado: now }, { merge: true }));
      continue;
    }
    const premios = premiosJornada(puntos, enIdeal, valor, cfg(s.config));
    for (const [m, p] of Object.entries(premios)) {
      await caja.mov(m, p.total, `Premio jornada ${jj.numero}: ${p.puesto}º${p.ideal ? ` + ${p.ideal / 1e6} M once ideal` : ""}`, "premio");
      await caja.op(b => b.set(db.doc("juegoEquipos/" + m), { total: FV.increment(puntos[m]), jornadas: FV.increment(1) }, { merge: true }));
    }
    const c = cfg(s.config);
    if (c.salarios) for (const m of Object.keys(premios)) {
      const sal = Math.round(valorPlantilla(s, m) * c.salarioPct / 100);
      if (sal) await caja.mov(m, -sal, `Salarios jornada ${jj.numero} (${c.salarioPct} %)`, "salario");
    }
    await caja.op(b => b.set(d.ref, { puntos, detalle, premios, enIdeal, cerrada: true, actualizado: now }, { merge: true }));
    const gana = Object.entries(premios).sort((a, b) => a[1].puesto - b[1].puesto)[0];
    if (gana) {
      // Resumen para el tablón: clasificación con premios, el mejor jugador de la jornada y el farolillo rojo.
      const ranking = Object.entries(premios).sort((a, b) => a[1].puesto - b[1].puesto)
        .map(([m, p]) => ({ m, pts: p.pts, puesto: p.puesto, premio: p.total, ideal: p.idealN || 0 }));
      let mejor = null;
      for (const [m, det] of Object.entries(detalle || {})) for (const d of det || []) {
        if (d.quien && (mejor === null || d.pts > mejor.pts)) mejor = { id: d.quien, m, pts: d.pts };
      }
      const ultimo = ranking.length > 2 ? ranking[ranking.length - 1] : null;
      await caja.evento({ tipo: "jornada", numero: jj.numero, ranking, mejor, ultimo: ultimo?.m || null,
        texto: `Jornada ${jj.numero}: gana ${gana[0]} con ${gana[1].pts} puntos${ultimo ? ` · farolillo rojo: ${ultimo.m}` : ""}`,
        titulo: `Jornada ${jj.numero}`, para: [...s.miembros], tab: "muro" });
    }
    log(`Jornada ${jj.numero} cerrada: ${JSON.stringify(puntos)}`);
  }
  await caja.flush();
}

// ---------- Ofertas entre jugadores: caducan a las 72 h (o lo que diga la liga) ----------
async function ofertas(db, s) {
  const horas = cfg(s?.config).ofertaHoras;
  const pend = (await db.collection("juegoOfertas").where("estado", "==", "pendiente").get()).docs;
  for (const d of pend) if (now - (d.data().ts || 0) > horas * 36e5) await d.ref.update({ estado: "caducada", resuelta: now });
}

// ---------- Votaciones ----------
async function votaciones(db, s) {
  const c = cfg(s.config);
  const abiertas = (await db.collection("juegoPropuestas").where("estado", "==", "abierta").get()).docs;
  for (const d of abiertas) {
    const p = d.data();
    const r = resultadoVoto(p, now, s.miembros.length);
    if (!r) continue;
    const upd = { estado: r, resuelta: now };
    const valorOk = p.cambio ? opcionValida(p.cambio.clave, p.cambio.valor) : null;
    if (r === "aprobada" && p.cambio && valorOk !== null) {
      await db.doc("juego/config").set({ [p.cambio.clave]: valorOk }, { merge: true });
      upd.aplicada = true;
    } else if (r === "aprobada") upd.paraArbitro = true;
    await d.ref.update(upd);
    await db.collection("juegoEventos").add({ tipo: "voto", publico: true, avisado: false, ts: now, para: [...s.miembros],
      titulo: r === "aprobada" ? "Propuesta aprobada" : "Propuesta rechazada", texto: p.titulo, tab: "votos" });
    log(`Propuesta «${p.titulo}»: ${r}`);
  }
}

// Cada liga guarda sus cosas en ligas/{código}/...: se le pasa al árbitro una vista de Firestore
// que antepone ese prefijo a todo lo que empieza por «juego» (lo común —pool, jornadas, avisos— no).
function vistaLiga(db, codigo) {
  const ruta = p => (p.startsWith("juego") ? `ligas/${codigo}/${p}` : p);
  return { collection: p => db.collection(ruta(p)), doc: p => db.doc(ruta(p)), batch: () => db.batch(), raiz: db };
}

async function arbitrarLiga(db0, ligaDoc) {
  const codigo = ligaDoc.id;
  const liga = ligaDoc.data();
  const db = vistaLiga(db0, codigo);
  const s = await load(db);
  s.miembros = Object.keys(liga.miembros || {});
  s.codigo = codigo;
  if (!(await iniciar(db, s))) return true;
  const pasos = [["valores", publicarValores], ["plantillas", plantillas], ["mercado", mercado], ["valores", publicarValores], ["cesiones", cesiones], ["saldo", chequeoSaldo], ["recordatorios", recordatorios], ["alineaciones", fijarAlineaciones], ["puntos", puntuarJornadas], ["votaciones", votaciones], ["ofertas", ofertas], ["avisos", d => avisarEventos(d, liga, codigo)]];
  let ok = true;
  for (const [nombre, fn] of pasos) {
    try { await fn(db, s); } catch (e) { ok = false; console.error(`[${codigo}] ERROR en ${nombre}:`, e.message); }
  }
  await db.doc("juego/arbitro").set({ ultimaRevision: now, ok, miembros: s.miembros.length });
  return ok;
}

async function main() {
  const db = initDb();
  const ligas = (await db.collection("ligas").get()).docs;
  let fallos = 0;
  for (const l of ligas) {
    const estado = (await db.doc(`ligas/${l.id}/juego/config`).get()).data()?.estado;
    if (!["arrancar", "activa"].includes(estado)) continue;
    log(`— Liga ${l.id} (${l.data().nombre || ""})`);
    if (!(await arbitrarLiga(db, l).catch(e => { console.error(e); return false; }))) fallos++;
  }
  // Notas de cronistas y SofaScore: una vez por pasada, para todas las ligas que las usan.
  try {
    const usan = [];
    for (const l of ligas) {
      const c = (await db.doc(`ligas/${l.id}/juego/config`).get()).data();
      if (c?.estado === "activa" && usaNotas(pesosDe(c))) usan.push(l.id);
    }
    const n = (await db.doc("jornada/actual").get()).data()?.numero;
    if (usan.length && n) log(`Notas: ${await actualizarNotas(db, [n - 1, n].filter(x => x > 0))} partidos leídos (ligas: ${usan.join(", ")})`);
  } catch (e) { console.warn("Notas:", e.message); }
  log(`Ligas revisadas: ${ligas.length}`);
  if (fallos) process.exitCode = 1;
}

main();
