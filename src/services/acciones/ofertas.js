// Ofertas entre miembros: hacer, retirar y responder.
import { runTransaction, updateDoc } from "firebase/firestore";
import { db } from "../../config/firebase.js";
import { UserError } from "../../lib/errors.js";
import { clausulaBaseDe } from "../../../shared/reglas.js";

// Acciones de ofertas, con los ayudantes de la liga (c).
export function accionesOfertas(c) {
  const { doc, collection, eqRef, cobra, fRef, vRef, parte, mov, evento, fmtM, sinJugador } = c;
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

  const cancelarOferta = id => updateDoc(doc(db, "juegoOfertas", id), { estado: "cancelada", resuelta: Date.now() });

  async function responderOferta(me, of, acepta, j) {
    const ref = doc(db, "juegoOfertas", of.id);
    const nombre = j.porId[of.playerId]?.n || of.playerId;
    if (!acepta) {
      await runTransaction(db, async t => {
        t.update(ref, { estado: "rechazada", resuelta: Date.now() });
        evento(t, { tipo: "oferta-no", publico: false, autor: me, titulo: "Oferta rechazada", texto: `${me} no te vende a ${nombre}`, para: [of.de], tab: "mercado" });
      });
      return;
    }
    if (j.plantillaDe(of.de).filter(p => !p.cedidoPor).length >= j.config.maxPlantilla) throw new UserError(`${of.de} tiene la plantilla llena`);
    const valor = j.valorDe(of.playerId);
    try { await aceptarOferta(me, of, j, ref, nombre, valor); }
    catch (e) {
      // El saldo del que ofreció no se ve: si las reglas lo rechazan, casi seguro es que ya no le llega.
      if (/permission|insufficient/i.test(String(e?.code || e?.message))) throw new UserError(`No se pudo: ${of.de} ya no tiene saldo para pagarlo`);
      throw e;
    }
  }

  async function aceptarOferta(me, of, j, ref, nombre, valor) {
    await runTransaction(db, async t => {
      const o = await t.get(ref); const f = await t.get(fRef(of.playerId));
      const yo = await t.get(eqRef(me));
      const v = await t.get(vRef(of.playerId));
      if (o.data()?.estado !== "pendiente") throw new UserError("Esta oferta ya no está");
      if (f.data()?.dueno !== me || f.data().cesion) throw new UserError("El jugador ya no está disponible");
      t.set(fRef(of.playerId), { id: f.data().id ?? of.playerId, dueno: of.de, compra: of.cantidad, fecha: Date.now(), clausulaBase: clausulaBaseDe(of.cantidad, valor, j.config), subidas: 0, invertido: 0,
        blindadoHasta: Date.now() + j.config.blindajeHoras * 36e5, cesion: null, origen: "oferta", anterior: me });
      t.update(eqRef(me), { alineacion: sinJugador(yo.data()?.alineacion, of.playerId), op: String(of.playerId) });
      cobra(t, me, of.cantidad, of.playerId);
      cobra(t, of.de, -of.cantidad, of.playerId);
      if (v.exists()) t.delete(vRef(of.playerId));
      t.update(ref, { estado: "aceptada", resuelta: Date.now() });
      parte(t, of.playerId, { tipo: "oferta", autor: me, otro: of.de, precio: of.cantidad, ref: of.id, delta: { [me]: of.cantidad, [of.de]: -of.cantidad } });
      mov(t, of.de, -of.cantidad, `Compra de ${nombre} a ${me}`, "oferta");
      mov(t, me, of.cantidad, `Venta de ${nombre} a ${of.de}`, "oferta");
      evento(t, { tipo: "traspaso", jugador: of.playerId, autor: me, otro: of.de, cantidad: of.cantidad, texto: `${me} vende a ${nombre} a ${of.de} por ${fmtM(of.cantidad)}`, titulo: "Oferta aceptada", para: [of.de], tab: "equipo" });
    });
  }
  return { ofertar, cancelarOferta, responderOferta };
}
