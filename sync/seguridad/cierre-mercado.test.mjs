// Pruebas del cierre del mercado: orden de pujas, empates, saldo, plantilla llena y puja mínima (100 % del valor).
// Se usa una base de datos falsa con las pujas dentro y se mira qué fichajes, cobros y avisos escribiría el árbitro.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mercado } from "../arbitro/mercado.mjs";
import { MERCADO_V, now } from "../arbitro/base.mjs";
import { CONFIG_INICIAL, ventaYaAceptada, ventasAceptadas } from "../../shared/reglas.js";
import { cesiones } from "../arbitro/acuerdos.mjs";

// Firestore de mentira: colecciones en memoria con get(), where() y limit(); las escrituras se apuntan en una lista.
function dbFalsa(colecciones = {}) {
  const escrito = [];
  let n = 0;
  const docsDe = nombre => (colecciones[nombre] || []).map(d => ({ id: d.id, ref: { ruta: `${nombre}/${d.id}` }, data: () => d.datos }));
  const consulta = (nombre, filtros = []) => ({
    where: (campo, _op, valor) => consulta(nombre, [...filtros, [campo, valor]]),
    limit: () => consulta(nombre, filtros),
    get: async () => {
      const docs = docsDe(nombre).filter(d => filtros.every(([campo, valor]) => d.data()[campo] === valor));
      return { docs, empty: !docs.length };
    }
  });
  const ref = ruta => ({
    ruta,
    get: async () => { const i = ruta.indexOf("/"); const d = (colecciones[ruta.slice(0, i)] || []).find(x => x.id === ruta.slice(i + 1)); return { exists: !!d, data: () => d?.datos }; },
    set: async () => {}, update: async () => {}, delete: async () => {}
  });
  const coleccion = nombre => ({ ...consulta(nombre), doc: () => ref(`${nombre}/auto${++n}`) });
  const batch = () => ({
    set: (r, datos, op) => escrito.push({ ruta: r.ruta, datos, op }),
    create: (r, datos) => escrito.push({ ruta: r.ruta, datos }),
    update: (r, datos) => escrito.push({ ruta: r.ruta, datos, update: true }),
    delete: r => escrito.push({ ruta: r.ruta, borrar: true }),
    commit: async () => {}
  });
  return { escrito, doc: ref, collection: coleccion, batch };
}

const puja = (member, playerId, cantidad, ts, valorVisto) => ({ id: `${member}__${playerId}`, datos: { member, playerId, cantidad, ts, ...(valorVisto ? { valorVisto } : {}) } });

// Liga de prueba: tres miembros con 50 M, jugadores 1 a 3 en el mercado (valen 5 M, 4 M y 3 M) y el cierre ya pasado.
function liga({ saldos = {}, fichajes = {}, items, config = {} } = {}) {
  const pool = [{ id: 1, v: 5e6, n: "Uno", pos: 4, pts: 10 }, { id: 2, v: 4e6, n: "Dos", pos: 3, pts: 10 }, { id: 3, v: 3e6, n: "Tres", pos: 2, pts: 10 }];
  const cierre = now - 60e3;
  return {
    config: { ...CONFIG_INICIAL, creada: now - 5 * 864e5, mercadoV: 3, ...config },
    pool, poolById: Object.fromEntries(pool.map(p => [p.id, p])), ajuste: {}, ventas: {}, fichajes,
    miembros: ["Ana", "Beto", "Cris"],
    equipos: { Ana: { saldo: 50e6, ...saldos.Ana }, Beto: { saldo: 50e6, ...saldos.Beto }, Cris: { saldo: 50e6, ...saldos.Cris } },
    mercado: { version: MERCADO_V, cierre, items: items || pool.map(p => ({ id: p.id, desde: cierre - 864e5, hasta: cierre, vendedor: null })) }
  };
}

// Lanza el cierre y devuelve los fichajes nuevos (id → dueño y precio), los cobros y las pujas que quedan sin borrar.
async function cierra(s, pujas, saldosVivos) {
  const db = dbFalsa({ juegoPujas: pujas, ...(saldosVivos ? { juegoSaldos: Object.entries(saldosVivos).map(([id, saldo]) => ({ id, datos: { saldo } })) } : {}) });
  const log = console.log;
  console.log = () => {};
  try { await mercado(db, s); } finally { console.log = log; }
  const cierreDoc = db.escrito.find(e => e.ruta === "juego/mercado" && e.datos.ultimoCierre);
  const ventas = cierreDoc?.datos.ultimoCierre.ventas || [];
  const cobros = db.escrito.filter(e => e.ruta.startsWith("juegoMovs/") && e.datos.tipo === "fichaje").map(e => [e.datos.member, e.datos.cantidad]);
  const borradas = db.escrito.filter(e => e.borrar && e.ruta.startsWith("juegoPujas/")).map(e => e.ruta);
  return { db, ventas, cobros, borradas, fichados: Object.fromEntries(ventas.map(v => [v.id, [v.comprador, v.cantidad]])) };
}

test("gana la puja más alta, paga lo que pujó y se borran todas las pujas", async () => {
  const s = liga();
  const r = await cierra(s, [puja("Ana", 1, 6e6, 1), puja("Beto", 1, 7e6, 2), puja("Cris", 1, 5.5e6, 3)]);
  assert.deepEqual(r.fichados, { 1: ["Beto", 7e6] });
  assert.deepEqual(r.cobros, [["Beto", -7e6]]);
  assert.equal(s.fichajes[1].dueno, "Beto");
  assert.equal(s.fichajes[1].compra, 7e6);
  assert.equal(r.borradas.length, 3, "las pujas perdidas también se borran");
});

test("si empatan, gana la que se hizo antes", async () => {
  const s = liga();
  const r = await cierra(s, [puja("Ana", 1, 6e6, 200), puja("Beto", 1, 6e6, 100), puja("Cris", 1, 6e6, 300)]);
  assert.deepEqual(r.fichados, { 1: ["Beto", 6e6] });
});

test("cada jugador va a una sola puja y cada miembro puede ganar varios jugadores", async () => {
  const s = liga();
  const r = await cierra(s, [puja("Ana", 1, 6e6, 1), puja("Ana", 2, 4.5e6, 2), puja("Beto", 2, 4e6, 3)]);
  assert.deepEqual(r.fichados, { 1: ["Ana", 6e6], 2: ["Ana", 4.5e6] });
});

test("puja mínima: por debajo del 100 % del valor se anula, justo el valor vale", async () => {
  const s = liga();
  const r = await cierra(s, [puja("Ana", 1, 4.99e6, 1), puja("Beto", 2, 4e6, 2), puja("Cris", 3, 2.7e6, 3)]);
  assert.deepEqual(r.fichados, { 2: ["Beto", 4e6] }, "el 99,8 % y el 90 % ya no entran; el 100 % sí");
  assert.equal(s.fichajes[1], undefined);
  assert.equal(s.fichajes[3], undefined);
});

test("el valor sube después de pujar: vale la puja hecha al valor que veía el jugador", async () => {
  const s = liga();
  s.pool[0].v = 5.4e6; // Uno valía 5 M al pujar y ahora vale 5,4 M
  const r = await cierra(s, [puja("Ana", 1, 5e6, 1, 5e6), puja("Beto", 2, 4e6, 2)]);
  assert.deepEqual(r.fichados, { 1: ["Ana", 5e6], 2: ["Beto", 4e6] });
});

test("sin valor visto (pujas antiguas) o con uno inventado muy bajo, manda el valor actual", async () => {
  const s = liga();
  s.pool[0].v = 5.4e6;
  const r = await cierra(s, [puja("Ana", 1, 5e6, 1), puja("Beto", 2, 1e6, 2, 1e6), puja("Cris", 3, 2.5e6, 3, 2.5e6)]);
  assert.deepEqual(r.fichados, {}, "sin valor visto, con 1 M inventado o con un 83 % no entra");
});

test("si la puja más alta no es válida, gana la siguiente válida", async () => {
  const s = liga();
  // Ana puja más de lo que puede (50 M de saldo + 25 % de una plantilla vacía = 50 M); Beto, algo razonable.
  const r = await cierra(s, [puja("Ana", 1, 60e6, 1), puja("Beto", 1, 5.2e6, 2)]);
  assert.deepEqual(r.fichados, { 1: ["Beto", 5.2e6] });
});

test("saldo: lo ya pujado en el cierre no se puede volver a gastar", async () => {
  const s = liga({ saldos: { Ana: { saldo: 8e6 } } });
  // Con 8 M, tras pagar 6 M por Uno solo le quedan 2 M: la puja de 4 M por Dos ya no le llega.
  const r = await cierra(s, [puja("Ana", 1, 6e6, 1), puja("Ana", 2, 4e6, 2)]);
  assert.deepEqual(r.fichados, { 1: ["Ana", 6e6] });
  assert.equal(s.fichajes[2], undefined);
});

test("la puja máxima suma el porcentaje del valor de la plantilla al saldo", async () => {
  // Ana tiene 1 M de saldo y un jugador de 40 M en plantilla: puede pujar hasta 1 M + 25 % de 40 M = 11 M.
  const s = liga({ saldos: { Ana: { saldo: 1e6 } }, fichajes: { 9: { id: 9, dueno: "Ana" } } });
  s.pool.push({ id: 9, v: 40e6, n: "Estrella", pos: 4, pts: 50 });
  s.poolById[9] = s.pool[3];
  const r = await cierra(s, [puja("Ana", 1, 11e6, 1), puja("Beto", 2, 4e6, 2)]);
  assert.deepEqual(r.fichados, { 1: ["Ana", 11e6], 2: ["Beto", 4e6] });
  const s2 = liga({ saldos: { Ana: { saldo: 1e6 } }, fichajes: { 9: { id: 9, dueno: "Ana" } } });
  s2.pool.push({ id: 9, v: 40e6, n: "Estrella", pos: 4, pts: 50 });
  s2.poolById[9] = s2.pool[3];
  const r2 = await cierra(s2, [puja("Ana", 1, 11.1e6, 1)]);
  assert.deepEqual(r2.fichados, {}, "pasarse de la puja máxima la anula");
});

test("plantilla llena: no ficha y gana la siguiente puja", async () => {
  const fichajes = Object.fromEntries(Array.from({ length: 24 }, (_, i) => [100 + i, { id: 100 + i, dueno: "Ana" }]));
  const s = liga({ fichajes });
  const r = await cierra(s, [puja("Ana", 1, 9e6, 1), puja("Beto", 1, 5e6, 2)]);
  assert.deepEqual(r.fichados, { 1: ["Beto", 5e6] });
});

test("un jugador no puede pujar por lo suyo cuando lo ha puesto a la venta", async () => {
  const s = liga({ fichajes: { 1: { id: 1, dueno: "Ana", compra: 4e6 } }, items: [{ id: 1, desde: now - 864e5, hasta: null, vendedor: "Ana" }] });
  s.ventas = { 1: { vendedor: "Ana", desde: now - 864e5 } };
  const r = await cierra(s, [puja("Ana", 1, 9e6, 1), puja("Beto", 1, 5e6, 2)]);
  assert.deepEqual(r.fichados, { 1: ["Beto", 5e6] });
  assert.equal(s.fichajes[1].dueno, "Beto");
  assert.ok(r.db.escrito.some(e => e.ruta.startsWith("juegoMovs/") && e.datos.member === "Ana" && e.datos.cantidad === 5e6), "el vendedor cobra lo que pagó el comprador");
});

test("sin pujas el mercado se cierra sin fichajes", async () => {
  const s = liga();
  const r = await cierra(s, []);
  assert.deepEqual(r.fichados, {});
  assert.equal(r.cobros.length, 0);
});

test("reintento tras un cierre cortado: un jugador que ya tiene dueño no se vuelve a cobrar", async () => {
  // El cierre anterior dejó fichado a Uno (Beto) pero lo dejó en la lista del mercado.
  const s = liga({ fichajes: { 1: { id: 1, dueno: "Beto", compra: 7e6, clausulaBase: 7e6, subidas: 0, invertido: 0, blindadoHasta: 0, cesion: null } } });
  const r = await cierra(s, [puja("Ana", 1, 8e6, 1)]);
  assert.deepEqual(r.cobros, [], "no hay cobro por un jugador ya vendido");
  assert.equal(s.fichajes[1].dueno, "Beto");
});

test("las pujas de un jugador se borran en el mismo lote que su fichaje", async () => {
  const s = liga();
  const r = await cierra(s, [puja("Ana", 1, 6e6, 1), puja("Beto", 1, 7e6, 2)]);
  const orden = r.db.escrito.map(e => (e.borrar && e.ruta.startsWith("juegoPujas/") ? "borra" : e.ruta === "juegoFichajes/1" ? "fichaje" : null)).filter(Boolean);
  assert.deepEqual(orden.sort(), ["borra", "borra", "fichaje"]);
  assert.equal(r.borradas.length, 2, "cada puja se borra una sola vez");
});

// R1 (carrera): si el pujador gastó justo en los segundos del cierre, su saldo vivo (juegoSaldos) ya no le llega,
// aunque la foto del inicio dijera que sí. La puja se anula y no se queda en negativo.
test("R1 puja anulada si el saldo vivo ya no llega (gasto en el cierre)", async () => {
  const s = liga();
  // Foto: Beto tiene 50 M. En vivo ya solo le queda 1 M (gastó fuera mientras corría el cierre).
  const r = await cierra(s, [puja("Beto", 1, 7e6, 1)], { Beto: 1e6 });
  assert.deepEqual(r.fichados, {}, "no se le adjudica una puja que ya no puede pagar");
  assert.deepEqual(r.cobros, [], "no se le cobra");
});

// Control: con el saldo vivo intacto, la misma puja sí gana (la deriva es 0).
test("con el saldo vivo intacto la puja gana como siempre", async () => {
  const s = liga();
  const r = await cierra(s, [puja("Beto", 1, 7e6, 1)], { Beto: 50e6 });
  assert.deepEqual(r.fichados, { 1: ["Beto", 7e6] });
});

// ---------- Ventas aceptadas: cuentan ya para pujar y para la deuda máxima ----------
// Ana no tiene saldo y ha puesto a la venta al jugador 9 (2 M), por el que la liga ofrece 6 M.
function ligaConVenta(estado, respuesta) {
  const s = liga({ saldos: { Ana: { saldo: 0 } } });
  s.pool.push({ id: 9, v: 2e6, n: "Nueve", pos: 2, pts: 1 });
  s.poolById[9] = s.pool[3];
  s.fichajes[9] = { id: 9, dueno: "Ana", compra: 2e6, fecha: now - 1e9, subidas: 0, invertido: 0, blindadoHasta: 0, cesion: null };
  s.mercado.items.push({ id: 9, desde: now - 864e5, hasta: null, vendedor: "Ana", oferta: { cantidad: 6e6, ts: now - 1e5, estado } });
  s.ventas = { 9: { vendedor: "Ana", desde: now - 864e5, ...(respuesta ? { respuesta } : {}) } };
  return s;
}

test("una puja que solo cabe con una venta aceptada a la liga gana", async () => {
  const r = await cierra(ligaConVenta("aceptada"), [puja("Ana", 1, 5e6, 1)]);
  assert.deepEqual(r.fichados[1], ["Ana", 5e6]);
  assert.ok(r.ventas.some(v => v.id === 9 && v.liga), "y la venta a la liga se cobra después");
});

test("con la oferta rechazada, esa misma puja se anula", async () => {
  const r = await cierra(ligaConVenta("rechazada"), [puja("Ana", 1, 5e6, 1)]);
  assert.deepEqual(r.fichados, {});
});

test("la última respuesta manda: aceptada pasa a rechazada y la puja se anula", async () => {
  const r = await cierra(ligaConVenta("aceptada", { estado: "rechazada", ts: now - 1e3 }), [puja("Ana", 1, 5e6, 1)]);
  assert.deepEqual(r.fichados, {});
});

test("la última respuesta manda: rechazada pasa a aceptada y la puja gana", async () => {
  const r = await cierra(ligaConVenta("rechazada", { estado: "aceptada", ts: now - 1e3 }), [puja("Ana", 1, 5e6, 1)]);
  assert.deepEqual(r.fichados[1], ["Ana", 5e6]);
});

test("una respuesta anterior a la oferta de la liga no vale", async () => {
  const r = await cierra(ligaConVenta("rechazada", { estado: "aceptada", ts: now - 2e5 }), [puja("Ana", 1, 5e6, 1)]);
  assert.deepEqual(r.fichados, {});
});

test("deuda máxima: el % del valor de la plantilla más lo aceptado a la liga y a otros miembros", async () => {
  const s = ligaConVenta("aceptada");
  const guardado = {};
  const db = { collection: () => ({ where: () => ({ get: async () => ({ docs: [{ data: () => ({ a: "Ana", estado: "acordada", playerId: 10, cantidad: 1e6 }) }] }) }) }),
    doc: ruta => ({ set: async d => { guardado[ruta] = d; } }) };
  s.fichajes[9].cesion = null;
  s.pool.push({ id: 10, v: 2e6, n: "Diez", pos: 3, pts: 1 });
  s.fichajes[10] = { id: 10, dueno: "Ana" };
  s.poolById[10] = s.pool.at(-1);
  const { limitesDeuda } = await import("../arbitro/mercado/valores.mjs");
  await limitesDeuda(db, s);
  const extra = 0.25 * 4e6;                 // 25 % del valor de su plantilla (los jugadores 9 y 10, de 2 M)
  assert.equal(guardado["juegoSaldos/Ana"].limite, extra + 6e6 + 1e6);
  assert.equal(guardado["juegoSaldos/Beto"].limite, 0);
});

// Con los id como texto, igual que los guarda la app (pool/actual).
const conTexto = s => { s.pool.forEach(p => { p.id = String(p.id); }); s.poolById = Object.fromEntries(s.pool.map(p => [p.id, p])); s.mercado.items.forEach(i => { i.id = String(i.id); }); return s; };
const avisos = r => r.db.escrito.filter(e => e.ruta.startsWith("juegoEventos/") && /perdida/i.test(e.datos.titulo || "")).map(e => [e.datos.para, e.datos.texto]);

test("quien gana unas pujas y pierde otras recibe el aviso con las perdidas", async () => {
  const r = await cierra(conTexto(liga()), [puja("Ana", "1", 6e6, 1), puja("Beto", "1", 7e6, 2), puja("Ana", "2", 4.5e6, 3), puja("Ana", "3", 3.1e6, 4), puja("Cris", "3", 4e6, 5)]);
  assert.deepEqual(avisos(r), [[["Ana"], "No te has llevado a Uno y Tres"]]);
});

test("una venta aceptada a la vez a la liga y a dos rivales solo cuenta una vez: la primera acordada", () => {
  const items = [{ id: "7", vendedor: "Ana", oferta: { cantidad: 5e6, estado: "aceptada" } }];
  const oferta = (cantidad, acordada) => ({ a: "Ana", playerId: "7", cantidad, estado: "acordada", acordada });
  assert.equal(ventasAceptadas("Ana", items, [oferta(9e6, 200), oferta(7e6, 100)]), 7e6);
  assert.equal(ventasAceptadas("Ana", items, []), 5e6);
  assert.equal(ventaYaAceptada("Ana", "7", items, []), true);
  assert.equal(ventaYaAceptada("Ana", "7", [], [{ ...oferta(7e6, 100), id: "o1" }], "o1"), false);
});

test("las cesiones sin contestar caducan a las 72 h o si el jugador ya no está", async () => {
  const c = (id, extra) => ({ id, datos: { de: "Ana", a: "Beto", playerId: "7", estado: "pendiente", ts: now - 36e5, ...extra } });
  const cambiados = [];
  const docs = [c("nueva", {}), c("vieja", { ts: now - 73 * 36e5 }), c("sinJugador", { playerId: "8" })];
  const db = { collection: () => ({ where: () => ({ get: async () => ({ docs: docs.map(d => ({ data: () => d.datos, ref: { update: async u => cambiados.push([d.id, u.estado]) } })) }) }) }), batch: () => ({ commit: async () => {} }) };
  await cesiones(db, { config: CONFIG_INICIAL, fichajes: { 7: { id: "7", dueno: "Ana", cesion: null } }, equipos: {} });
  assert.deepEqual(cambiados, [["vieja", "caducada"], ["sinJugador", "caducada"]]);
});

test("una ficha que dice ser otro jugador no saca al mercado a ese otro", async () => {
  const s = liga({ fichajes: { 1: { id: 1, dueno: "Ana", compra: 5e6 }, 3: { id: 1, dueno: "Beto", compra: 3e6 } }, items: [] });
  s.ventas = { 3: { vendedor: "Beto", desde: 1 } };
  const r = await cierra(s, [puja("Cris", 1, 6e6, 1, 5e6)]);
  assert.deepEqual(r.fichados, {});
  assert.equal(s.fichajes[1].dueno, "Ana");
  assert.deepEqual(r.cobros, []);
});

test("un once roto del vendedor no para el cierre", async () => {
  for (const alineacion of [{ titulares: "x", banquillo: 3 }, 5]) {
    const s = liga({ fichajes: { 3: { id: 3, dueno: "Beto", compra: 3e6 } }, items: [] });
    s.ventas = { 3: { vendedor: "Beto", desde: 1 } };
    s.equipos.Beto.alineacion = alineacion;
    const r = await cierra(s, [puja("Cris", 3, 4e6, 1, 3e6)]);
    assert.deepEqual(r.fichados, { 3: ["Cris", 4e6] });
  }
});
