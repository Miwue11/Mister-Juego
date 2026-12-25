// Cesiones: ofrecer un jugador cedido unos días y responder a una cesión.
import { runTransaction, updateDoc } from "firebase/firestore";
import { db } from "../../config/firebase.js";
import { UserError } from "../../lib/errors.js";
import { puedePagar, ventaYaAceptada } from "../../../shared/reglas.js";

// Acciones de cesiones, con los ayudantes de la liga (c).
export function accionesCesiones(c) {
  const { doc, collection, eqRef, sRef, cobra, saldoDe, fRef, vRef, parte, mov, evento, fmtM, sinJugador } = c;
  async function ofrecerCesion(me, id, a, dias, precio, j) {
    if (![3, 7, 14, 28].includes(dias)) throw new UserError("Duración no válida");
    if (ventaYaAceptada(me, id, j.mercado?.items, j.ofertas)) throw new UserError("Ya has aceptado venderlo");
    await runTransaction(db, async t => {
      if ((await t.get(vRef(id))).exists()) throw new UserError("Está en venta: quítalo antes del mercado");
      t.set(doc(collection(db, "juegoCesiones")), { de: me, a, playerId: id, dias, precio: Math.max(0, Math.round(precio)), estado: "pendiente", ts: Date.now() });
      evento(t, { tipo: "cesion-oferta", publico: false, jugador: id, autor: me, titulo: "Te ofrecen una cesión", texto: `${me} te cede un jugador ${dias} días por ${fmtM(precio)}`, para: [a], tab: "equipo" });
    });
  }

  async function responderCesion(me, ces, acepta, j) {
    const ref = doc(db, "juegoCesiones", ces.id);
    if (!acepta) return updateDoc(ref, { estado: "rechazada", resuelta: Date.now() });
    const nombre = j.porId[ces.playerId]?.n || ces.playerId;
    if (ventaYaAceptada(ces.de, ces.playerId, [], j.ofertas)) throw new UserError("El jugador ya no está disponible");
    await runTransaction(db, async t => {
      const v = await t.get(vRef(ces.playerId));
      const c = await t.get(ref); const f = await t.get(fRef(ces.playerId));
      const yo = await t.get(sRef(me)); const el = await t.get(eqRef(ces.de));
      if (c.data()?.estado !== "pendiente" || c.data().a !== me) throw new UserError("Esta cesión ya no está");
      if (f.data()?.dueno !== ces.de || f.data().cesion) throw new UserError("El jugador ya no está disponible");
      if (v.exists()) throw new UserError("El jugador está en venta");
      if (!puedePagar(saldoDe(yo), ces.precio, yo.data()?.limite)) throw new UserError("Te pasarías de tu deuda máxima");
      t.update(fRef(ces.playerId), { cesion: { a: me, desde: Date.now(), hasta: Date.now() + ces.dias * 864e5 } });
      cobra(t, me, -ces.precio, ces.playerId);
      cobra(t, ces.de, ces.precio, ces.playerId);
      t.update(eqRef(ces.de), { alineacion: sinJugador(el.data()?.alineacion, ces.playerId), op: String(ces.playerId) });
      t.update(ref, { estado: "aceptada", resuelta: Date.now() });
      parte(t, ces.playerId, { tipo: "cesion", autor: me, otro: ces.de, precio: ces.precio, ref: ces.id, delta: { [me]: -ces.precio, [ces.de]: ces.precio } });
      evento(t, { tipo: "cesion", jugador: ces.playerId, autor: me, otro: ces.de, cantidad: ces.precio, texto: `${ces.de} cede a ${nombre} a ${me} (${ces.dias} días)`, titulo: "Cesión aceptada", para: [ces.de], tab: "equipo" });
      if (ces.precio) { mov(t, me, -ces.precio, `Cesión de ${nombre} (${ces.dias} días)`, "cesion"); mov(t, ces.de, ces.precio, `Cedes a ${nombre} a ${me}`, "cesion"); }
    });
  }
  // Retirar tu oferta de cesión mientras no la hayan contestado.
  async function cancelarCesion(ces) {
    const ref = doc(db, "juegoCesiones", ces.id);
    await runTransaction(db, async t => {
      if ((await t.get(ref)).data()?.estado !== "pendiente") throw new UserError("Esta cesión ya no está");
      t.update(ref, { estado: "cancelada", resuelta: Date.now() });
    });
  }
  return { ofrecerCesion, responderCesion, cancelarCesion };
}
