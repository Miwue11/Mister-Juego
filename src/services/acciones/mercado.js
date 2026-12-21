// Mercado: pujar, ponerse a la venta, responder a la oferta de la liga y venta inmediata.
import { deleteDoc, runTransaction, setDoc, updateDoc } from "firebase/firestore";
import { db } from "../../config/firebase.js";
import { UserError } from "../../lib/errors.js";

// Acciones del mercado, con los ayudantes de la liga (c).
export function accionesMercado(c) {
  const { doc, eqRef, cobra, fRef, vRef, parte, mov, evento, fmtM, sinJugador } = c;
  async function pujar(me, id, cantidad, j) {
    const item = (j.mercado?.items || []).find(i => i.id === id);
    if (!item) throw new UserError("Ya no está en el mercado");
    if (item.vendedor === me) throw new UserError("Es tuyo");
    if (!j.miEquipo) throw new UserError("Primero empieza tu equipo");
    if (j.miEquipo.pideAleatorio) throw new UserError("Espera a que llegue tu plantilla");
    const valor = j.valorDe(id);
    if (cantidad < valor) throw new UserError("La puja mínima es su valor");
    if (cantidad > j.pujaMax) throw new UserError("Supera tu puja máxima");
    if (j.plantillaDe(me).filter(p => !p.cedidoPor).length >= j.config.maxPlantilla) throw new UserError("Tienes la plantilla llena");
    await setDoc(doc(db, "juegoPujas", `${me}__${id}`), { member: me, playerId: id, cantidad: Math.round(cantidad), valorVisto: Math.round(valor), ts: Date.now() });
  }

  const quitarPuja = (me, id) => deleteDoc(doc(db, "juegoPujas", `${me}__${id}`));

  // Poner en venta: se apunta en juegoVentas y el árbitro lo pasa al mercado. La liga hace su oferta
  // a las 5:00 y a las 17:00, como Mister; se cobra al cierre si la aceptas.
  async function ponerEnVenta(me, id, j) {
    const f = j?.fichajes?.[id];
    if (f && f.dueno !== me) throw new UserError("No es tuyo");
    if (f?.cesion) throw new UserError("Está cedido");
    await setDoc(vRef(id), { vendedor: me, desde: Date.now() });
  }

  // Aceptar o rechazar la oferta de la liga por un jugador tuyo en venta.
  async function responderOfertaMaquina(me, id, acepta) {
    await updateDoc(vRef(id), { respuesta: { estado: acepta ? "aceptada" : "rechazada", ts: Date.now() } });
  }

  const quitarDeVenta = (me, id) => deleteDoc(vRef(id));

  async function ventaInmediata(me, id, j) {
    if (!j.config.ventaInmediata) throw new UserError("La venta inmediata está desactivada");
    const precio = Math.round(j.valorDe(id) * j.config.ventaPct / 100);
    const nombre = j.porId[id]?.n || id;
    await runTransaction(db, async t => {
      const f = await t.get(fRef(id));
      const e = await t.get(eqRef(me));
      const v = await t.get(vRef(id));
      if (!f.exists() || f.data().dueno !== me) throw new UserError("No es tuyo");
      if (f.data().cesion) throw new UserError("Está cedido");
      t.delete(fRef(id));
      t.update(eqRef(me), { alineacion: sinJugador(e.data().alineacion, id), op: String(id) });
      cobra(t, me, precio, id);
      if (v.exists()) t.delete(vRef(id));
      parte(t, id, { tipo: "venta", autor: me, precio, delta: { [me]: precio } });
      mov(t, me, precio, `Venta inmediata de ${nombre} (${j.config.ventaPct} %)`, "venta");
      evento(t, { tipo: "venta", jugador: id, autor: me, cantidad: precio, texto: `${me} vende a ${nombre} a la máquina por ${fmtM(precio)}`, para: [] });
    });
    return precio;
  }
  return { pujar, quitarPuja, ponerEnVenta, responderOfertaMaquina, quitarDeVenta, ventaInmediata };
}
