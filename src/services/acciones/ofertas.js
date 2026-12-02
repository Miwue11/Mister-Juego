// Ofertas entre miembros: hacer, retirar y responder. El traspaso lo hace el árbitro en el cierre del mercado.
import { runTransaction } from "firebase/firestore";
import { db } from "../../config/firebase.js";
import { UserError } from "../../lib/errors.js";

// Acciones de ofertas, con los ayudantes de la liga (c).
export function accionesOfertas(c) {
  const { doc, collection, cobra, parte, mov, evento, fmtM } = c;
  async function ofertar(me, id, cantidad, j) {
    const f = j.fichajes[id];
    if (!f || f.dueno === me) throw new UserError("No se puede");
    if (f.cesion) throw new UserError("Está cedido");
    if (!(cantidad > 0)) throw new UserError("Pon una cantidad");
    if ((j.miEquipo?.saldo || 0) < cantidad) throw new UserError("No tienes saldo para esa oferta");
    const nombre = j.porId[id]?.n || id;
    await runTransaction(db, async t => {
      t.set(doc(collection(db, "juegoOfertas")), { de: me, a: f.dueno, playerId: id, cantidad: Math.round(cantidad), estado: "pendiente", ts: Date.now() });
      evento(t, { tipo: "oferta", publico: false, jugador: id, autor: me, titulo: "Oferta por tu jugador", texto: `${me} ofrece ${fmtM(cantidad)} por ${nombre}`, para: [f.dueno], tab: "equipo" });
    });
  }

  // Retirar tu oferta: solo mientras el otro no la haya aceptado (las reglas lo comprueban también).
  async function cancelarOferta(id) {
    await runTransaction(db, async t => {
      const o = await t.get(doc(db, "juegoOfertas", id));
      if (o.data()?.estado !== "pendiente") throw new UserError("Ya la han aceptado: se completa al cierre del mercado y no se puede retirar");
      t.update(o.ref, { estado: "cancelada", resuelta: Date.now() });
    });
  }

  // Aceptar o rechazar una oferta recibida. Aceptarla no traspasa el jugador todavía: queda «acordada», al que
  // ofreció se le retira ya el dinero (reserva) y el árbitro completa el traspaso en el cierre del mercado.
  async function responderOferta(me, of, acepta, j) {
    const ref = doc(db, "juegoOfertas", of.id);
    const nombre = j.porId[of.playerId]?.n || of.playerId;
    if (acepta && j.plantillaDe(of.de).filter(p => !p.cedidoPor).length >= j.config.maxPlantilla) throw new UserError(`${of.de} tiene la plantilla llena`);
    try {
      await runTransaction(db, async t => {
        const o = await t.get(ref);
        if (o.data()?.estado !== "pendiente") throw new UserError("Esta oferta ya no está");
        if (acepta) {
          t.update(ref, { estado: "acordada", acordada: Date.now(), reservada: true });
          parte(t, of.playerId, { tipo: "reserva", autor: me, otro: of.de, precio: of.cantidad, ref: of.id, delta: { [of.de]: -of.cantidad } });
          cobra(t, of.de, -of.cantidad, of.playerId);
          mov(t, of.de, -of.cantidad, `Reservado para comprar a ${nombre} (oferta aceptada)`, "oferta");
        } else t.update(ref, { estado: "rechazada", resuelta: Date.now() });
        evento(t, acepta
          ? { tipo: "oferta-si", publico: false, autor: me, titulo: "Oferta aceptada", texto: `${me} acepta tu oferta por ${nombre}: se te retira ${fmtM(of.cantidad)} y el traspaso se hace en el cierre del mercado`, para: [of.de], tab: "equipo" }
          : { tipo: "oferta-no", publico: false, autor: me, titulo: "Oferta rechazada", texto: `${me} no te vende a ${nombre}`, para: [of.de], tab: "mercado" });
      });
    } catch (e) {
      // El saldo del que ofreció no se ve: si las reglas lo rechazan al aceptar, casi seguro es que ya no le llega.
      if (acepta && /permission|insufficient/i.test(String(e?.code || e?.message))) throw new UserError(`No se pudo: a ${of.de} ya no le llega el dinero`);
      throw e;
    }
  }

  // Echarse atrás de una oferta que habías aceptado, antes de que se complete en el cierre.
  async function desacordarOferta(me, of, j) {
    const ref = doc(db, "juegoOfertas", of.id);
    const nombre = j.porId[of.playerId]?.n || of.playerId;
    await runTransaction(db, async t => {
      const o = await t.get(ref);
      if (o.data()?.estado !== "acordada") throw new UserError("Esta oferta ya no está");
      t.update(ref, { estado: "pendiente", reservada: false });
      // Le devuelves el dinero que se le retiró al aceptarla.
      if (o.data().reservada) {
        parte(t, of.playerId, { tipo: "devolucion", autor: me, otro: of.de, precio: of.cantidad, ref: of.id, delta: { [of.de]: of.cantidad } });
        cobra(t, of.de, of.cantidad, of.playerId);
        mov(t, of.de, of.cantidad, `Devuelto: ${me} ya no acepta tu oferta por ${nombre}`, "oferta");
      }
      evento(t, { tipo: "oferta-no", publico: false, autor: me, titulo: "Oferta en el aire", texto: `${me} ya no acepta tu oferta por ${nombre}: te devolvemos el dinero y vuelve a estar pendiente`, para: [of.de], tab: "equipo" });
    });
  }
  return { ofertar, cancelarOferta, responderOferta, desacordarOferta };
}
