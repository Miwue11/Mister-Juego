// Ofertas entre miembros: hacer, retirar y responder. El traspaso lo hace el árbitro en el cierre del mercado.
import { runTransaction } from "firebase/firestore";
import { db } from "../../config/firebase.js";
import { UserError } from "../../lib/errors.js";
import { puedePagar, ventaYaAceptada } from "../../../shared/reglas.js";

const nombreDe = (j, id) => j.porId[id]?.n || id;

async function ofertar(c, me, id, cantidad, j) {
  const { doc, collection, evento, fmtM } = c;
  const f = j.fichajes[id];
  if (!f || f.dueno === me) throw new UserError("No se puede");
  if (f.cesion) throw new UserError("Está cedido");
  if (j.plantillaLlena(me)) throw new UserError("Tienes la plantilla llena");
  if (!(cantidad > 0)) throw new UserError("Pon una cantidad");
  if (!puedePagar(j.miEquipo?.saldo, cantidad, j.deudaMax)) throw new UserError("Te pasarías de tu deuda máxima");
  const nombre = nombreDe(j, id);
  await runTransaction(db, async t => {
    t.set(doc(collection(db, "juegoOfertas")), { de: me, a: f.dueno, playerId: id, cantidad: Math.round(cantidad), estado: "pendiente", ts: Date.now() });
    evento(t, { tipo: "oferta", publico: false, jugador: id, autor: me, titulo: "Oferta por tu jugador", texto: `${me} ofrece ${fmtM(cantidad)} por ${nombre}`, para: [f.dueno], tab: "equipo" });
  });
}

// Retirar tu oferta: solo mientras el otro no la haya aceptado (las reglas lo comprueban también).
async function cancelarOferta(c, id) {
  await runTransaction(db, async t => {
    const o = await t.get(c.doc(db, "juegoOfertas", id));
    if (o.data()?.estado !== "pendiente") throw new UserError("Ya la han aceptado: se completa al cierre del mercado y no se puede retirar");
    t.update(o.ref, { estado: "cancelada", resuelta: Date.now() });
  });
}

// Al aceptar, al que ofreció se le retira ya el dinero (reserva) y la oferta queda «acordada».
function reservarDinero(c, t, ref, me, of, nombre) {
  const { parte, cobra, mov } = c;
  t.update(ref, { estado: "acordada", acordada: Date.now(), reservada: true });
  parte(t, of.playerId, { tipo: "reserva", autor: me, otro: of.de, precio: of.cantidad, ref: of.id, delta: { [of.de]: -of.cantidad } });
  cobra(t, of.de, -of.cantidad, of.playerId);
  mov(t, of.de, -of.cantidad, `Reservado para comprar a ${nombre} (oferta aceptada)`, "oferta");
}

// El aviso privado al que ofreció, según se haya aceptado o rechazado.
function avisoRespuesta(c, t, me, of, nombre, acepta) {
  c.evento(t, acepta
    ? { tipo: "oferta-si", publico: false, autor: me, titulo: "Oferta aceptada", texto: `${me} acepta tu oferta por ${nombre}: se te retira ${c.fmtM(of.cantidad)} y el traspaso se hace en el cierre del mercado`, para: [of.de], tab: "equipo" }
    : { tipo: "oferta-no", publico: false, autor: me, titulo: "Oferta rechazada", texto: `${me} no te vende a ${nombre}`, para: [of.de], tab: "mercado" });
}

// Aceptar o rechazar una oferta recibida. Aceptarla no traspasa el jugador todavía: el árbitro lo completa en el cierre del mercado.
async function responderOferta(c, me, of, acepta, j) {
  const ref = c.doc(db, "juegoOfertas", of.id);
  const nombre = nombreDe(j, of.playerId);
  if (acepta && ventaYaAceptada(me, of.playerId, j.mercado?.items, j.ofertas, of.id)) throw new UserError(`Ya has aceptado vender a ${nombre}: échate atrás antes de aceptar otra`);
  if (acepta && j.plantillaLlena(of.de)) throw new UserError(`${of.de} tiene la plantilla llena`);
  try {
    await runTransaction(db, async t => {
      const o = await t.get(ref);
      if (o.data()?.estado !== "pendiente") throw new UserError("Esta oferta ya no está");
      if (acepta) reservarDinero(c, t, ref, me, of, nombre);
      else t.update(ref, { estado: "rechazada", resuelta: Date.now() });
      avisoRespuesta(c, t, me, of, nombre, acepta);
    });
  } catch (e) {
    // El saldo del que ofreció no se ve: si las reglas lo rechazan al aceptar, casi seguro es que ya no le llega.
    if (acepta && /permission|insufficient/i.test(String(e?.code || e?.message))) throw new UserError(`No se pudo: a ${of.de} ya no le llega el dinero`);
    throw e;
  }
}

// Le devuelves al que ofreció el dinero que se le retiró al aceptar.
function devolverReserva(c, t, me, of, nombre) {
  const { parte, cobra, mov } = c;
  parte(t, of.playerId, { tipo: "devolucion", autor: me, otro: of.de, precio: of.cantidad, ref: of.id, delta: { [of.de]: of.cantidad } });
  cobra(t, of.de, of.cantidad, of.playerId);
  mov(t, of.de, of.cantidad, `Devuelto: ${me} ya no acepta tu oferta por ${nombre}`, "oferta");
}

// Echarse atrás de una oferta que habías aceptado, antes de que se complete en el cierre.
async function desacordarOferta(c, me, of, j) {
  const ref = c.doc(db, "juegoOfertas", of.id);
  const nombre = nombreDe(j, of.playerId);
  // Solo si, sin ese dinero, no te pasas de tu deuda máxima (lo que ya has gastado cuenta).
  if (!puedePagar(j.miEquipo?.saldo, 0, j.deudaViva - of.cantidad)) throw new UserError("Ya has gastado ese dinero: sin él te pasarías de tu deuda máxima");
  await runTransaction(db, async t => {
    const o = await t.get(ref);
    if (o.data()?.estado !== "acordada") throw new UserError("Esta oferta ya no está");
    t.update(ref, { estado: "pendiente", reservada: false });
    if (o.data().reservada) devolverReserva(c, t, me, of, nombre);
    c.evento(t, { tipo: "oferta-no", publico: false, autor: me, titulo: "Oferta en el aire", texto: `${me} ya no acepta tu oferta por ${nombre}: te devolvemos el dinero y vuelve a estar pendiente`, para: [of.de], tab: "equipo" });
  });
}

// Acciones de ofertas, con los ayudantes de la liga (c).
export function accionesOfertas(c) {
  return {
    ofertar: (...a) => ofertar(c, ...a),
    cancelarOferta: (...a) => cancelarOferta(c, ...a),
    responderOferta: (...a) => responderOferta(c, ...a),
    desacordarOferta: (...a) => desacordarOferta(c, ...a),
  };
}
