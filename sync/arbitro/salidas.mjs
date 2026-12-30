// Jugadores que se han ido de LaLiga: cuando faltan 48 h seguidas de la lista de Mister, salen de las plantillas
// y del mercado, su dueño cobra el último valor y le llega un aviso. Los onces ya fijados no se tocan.
import { listaFiable, revisarBajas } from "../../shared/reglas.js";
import { Caja, FV, fmtM, log, now, quitarDeAlineacion, valorDe } from "./base.mjs";

// Nombre del jugador: ya no está en la lista, se lee de su ficha.
const nombreDe = async (db, id) => (await db.raiz.doc("fichas/m" + id).get()).data()?.nombre || "Un jugador";

// Quita al jugador y paga a su dueño en una transacción (así un clausulazo a la vez no le paga a quien no es).
async function liberar(db, s, id, nombre) {
  return db.raiz.runTransaction(async t => {
    const ref = db.doc("juegoFichajes/" + id);
    const f = (await t.get(ref)).data();
    if (!f) return null;
    const cantidad = Math.round(s.valores?.valor?.[id] ?? f.compra ?? valorDe(s, id));
    t.delete(ref);
    if (s.equipos[f.dueno]) {
      t.set(db.collection("juegoMovs").doc(), { member: f.dueno, cantidad, concepto: `${nombre} ya no está en LaLiga`, tipo: "salida", ts: now });
      t.set(db.doc("juegoSaldos/" + f.dueno), { saldo: FV.increment(cantidad) }, { merge: true });
    }
    return { f, cantidad };
  });
}

// Cierra una oferta o cesión por él mirando cómo está en ese mismo momento: si el dueño acaba de aceptarla o de
// echarse atrás desde la app, no se devuelve dos veces ni se pierde el dinero reservado.
async function anular(db, s, ref, nombre) {
  const devuelto = await db.raiz.runTransaction(async t => {
    const a = (await t.get(ref)).data();
    if (a?.estado === "pendiente") t.update(ref, { estado: "caducada", resuelta: now });
    if (a?.estado !== "acordada") return null;
    t.update(ref, { estado: "fallida", motivo: "el jugador ya no está en LaLiga", resuelta: now });
    if (!a.reservada || !s.equipos[a.de]) return null;
    t.set(db.collection("juegoMovs").doc(), { member: a.de, cantidad: a.cantidad, concepto: `Devuelto: ${nombre} ya no está en LaLiga`, tipo: "oferta", ts: now });
    t.set(db.doc("juegoSaldos/" + a.de), { saldo: FV.increment(a.cantidad) }, { merge: true });
    return a;
  });
  // También el saldo de esta pasada: si no, el chequeo de saldo le vería aún en negativo.
  if (devuelto) s.equipos[devuelto.de].saldo = (+s.equipos[devuelto.de].saldo || 0) + devuelto.cantidad;
}

// Ofertas y cesiones por él que quedan sin sentido.
async function anularAcuerdos(db, s, id, nombre) {
  for (const col of ["juegoOfertas", "juegoCesiones"])
    for (const estado of ["acordada", "pendiente"])
      for (const d of (await db.collection(col).where("estado", "==", estado).get()).docs)
        if (String(d.data().playerId) === id) await anular(db, s, d.ref, nombre);
}

// Lo que quede de él en el mercado: su anuncio, las pujas y la venta pedida.
async function sacarDelMercado(db, s, caja, id) {
  for (const d of (await db.collection("juegoPujas").get()).docs)
    if (String(d.data().playerId) === id) await caja.op(b => b.delete(d.ref));
  if (s.ventas?.[id]) { await caja.op(b => b.delete(db.doc("juegoVentas/" + id))); delete s.ventas[id]; }
  const items = s.mercado?.items || [];
  if (!items.some(i => String(i.id) === id)) return;
  s.mercado.items = items.filter(i => String(i.id) !== id);
  await caja.op(b => b.update(db.doc("juego/mercado"), { items: s.mercado.items }));
}

async function darSalida(db, s, id) {
  const nombre = await nombreDe(db, id);
  const caja = new Caja(db);
  await anularAcuerdos(db, s, id, nombre);
  await sacarDelMercado(db, s, caja, id);
  await caja.flush();
  const hecho = await liberar(db, s, id, nombre);
  if (!hecho) return;
  const { f, cantidad } = hecho;
  delete s.fichajes[id];
  for (const m of [f.dueno, f.cesion?.a].filter(Boolean)) await quitarDeAlineacion(caja, s, m, id);
  if (s.equipos[f.dueno]) {
    s.equipos[f.dueno].saldo = (+s.equipos[f.dueno].saldo || 0) + cantidad;
    await caja.evento({ tipo: "aviso", publico: false, titulo: "Jugador fuera de LaLiga",
      texto: `${nombre} ya no está en LaLiga: sale de tu plantilla y cobras ${fmtM(cantidad)}`, para: [f.dueno], tab: "equipo" });
  }
  if (f.cesion?.a) await caja.evento({ tipo: "aviso", publico: false, titulo: "Cesión terminada",
    texto: `${nombre} ya no está en LaLiga y deja tu plantilla`, para: [f.cesion.a], tab: "equipo" });
  await caja.flush();
  log(`Salida de LaLiga: ${id}`);
}

export async function salidas(db, s) {
  if (!s.registro || !listaFiable(s.pool, s.fuentePool, s.registro)) return;
  const tenidos = [...Object.keys(s.fichajes), ...(s.mercado?.items || []).map(i => i.id)];
  const { faltan, idos } = revisarBajas(s.registro.faltan, tenidos, id => !!s.poolById[id], s.fechaPool);
  // Cada liga solo mira los suyos: se apunta lo nuevo y se borra lo que ha vuelto a la lista.
  const antes = s.registro.faltan || {};
  const juntos = Object.fromEntries(Object.entries({ ...antes, ...faltan }).filter(([id]) => !s.poolById[id]));
  if (JSON.stringify(juntos) !== JSON.stringify(antes)) {
    s.registro = { ...s.registro, faltan: juntos };
    await db.raiz.doc("pool/registro").set(s.registro);
  }
  for (const id of idos) await darSalida(db, s, id);
}
