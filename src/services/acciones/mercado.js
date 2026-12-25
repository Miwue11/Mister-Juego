// Mercado: pujar, ponerse a la venta, responder a la oferta de la liga y venta inmediata.
import { deleteDoc, runTransaction, setDoc, updateDoc } from "firebase/firestore";
import { db } from "../../config/firebase.js";
import { UserError } from "../../lib/errors.js";
import { puedePagar, ventaYaAceptada } from "../../../shared/reglas.js";

// Las condiciones para pujar; lanza el motivo si no se puede.
function comprobarPuja(me, id, cantidad, j) {
  const item = (j.mercado?.items || []).find(i => i.id === id);
  if (!item) throw new UserError("Ya no está en el mercado");
  if (item.vendedor === me) throw new UserError("Es tuyo");
  if (!j.miEquipo) throw new UserError("Primero empieza tu equipo");
  if (j.miEquipo.pideAleatorio) throw new UserError("Espera a que llegue tu plantilla");
  if (j.plantillaLlena(me)) throw new UserError("Tienes la plantilla llena");
  if (cantidad < j.valorDe(id)) throw new UserError("La puja mínima es su valor");
  if (cantidad > j.pujaMax) throw new UserError("Supera tu puja máxima");
}

async function pujar(c, me, id, cantidad, j) {
  comprobarPuja(me, id, cantidad, j);
  await setDoc(c.doc(db, "juegoPujas", `${me}__${id}`), { member: me, playerId: id, cantidad: Math.round(cantidad), valorVisto: Math.round(j.valorDe(id)), ts: Date.now() });
}

const quitarPuja = (c, me, id) => deleteDoc(c.doc(db, "juegoPujas", `${me}__${id}`));

// Poner en venta: se apunta en juegoVentas y el árbitro lo pasa al mercado. La liga hace su oferta
// a las 5:00 y a las 17:00, como Mister; se cobra al cierre si la aceptas.
async function ponerEnVenta(c, me, id, j) {
  const f = j?.fichajes?.[id];
  if (f && f.dueno !== me) throw new UserError("No es tuyo");
  if (f?.cesion) throw new UserError("Está cedido");
  await setDoc(c.vRef(id), { vendedor: me, desde: Date.now() });
}

// Aceptar o rechazar la oferta de la liga por un jugador tuyo en venta.
// Puedes cambiar de idea hasta el cierre del mercado; deshacer una aceptada solo si, sin ese dinero, no te pasas de tu deuda máxima.
async function responderOfertaMaquina(c, me, id, acepta, j) {
  const antes = j?.misVentas?.find(i => i.id === id)?.oferta;
  if (!acepta && antes?.estado === "aceptada" && !puedePagar(j.miEquipo?.saldo, 0, j.deudaViva - antes.cantidad)) {
    throw new UserError("Ya has gastado ese dinero: sin él te pasarías de tu deuda máxima");
  }
  if (acepta && ventaYaAceptada(me, id, [], j.ofertas)) throw new UserError("Ya has aceptado la oferta de un rival por él: échate atrás antes");
  await updateDoc(c.vRef(id), { respuesta: { estado: acepta ? "aceptada" : "rechazada", ts: Date.now() } });
}

const quitarDeVenta = (c, me, id) => deleteDoc(c.vRef(id));

// Dentro de la transacción: el jugador sale de tu plantilla y de tu once, y cobras el precio.
function cobrarVenta(c, t, me, id, precio, nombre, j, alineacion, enVenta) {
  const { eqRef, fRef, vRef, cobra, parte, mov, evento, fmtM, sinJugador } = c;
  t.delete(fRef(id));
  t.update(eqRef(me), { alineacion: sinJugador(alineacion, id), op: String(id) });
  cobra(t, me, precio, id);
  if (enVenta) t.delete(vRef(id));
  parte(t, id, { tipo: "venta", autor: me, precio, delta: { [me]: precio } });
  mov(t, me, precio, `Venta inmediata de ${nombre} (${j.config.ventaPct} %)`, "venta");
  evento(t, { tipo: "venta", jugador: id, autor: me, cantidad: precio, texto: `${me} vende a ${nombre} a la máquina por ${fmtM(precio)}`, para: [] });
}

async function ventaInmediata(c, me, id, j) {
  if (!j.config.ventaInmediata) throw new UserError("La venta inmediata está desactivada");
  const precio = Math.round(j.valorDe(id) * j.config.ventaPct / 100);
  const nombre = j.porId[id]?.n || id;
  await runTransaction(db, async t => {
    const f = await t.get(c.fRef(id));
    const e = await t.get(c.eqRef(me));
    const v = await t.get(c.vRef(id));
    if (!f.exists() || f.data().dueno !== me) throw new UserError("No es tuyo");
    if (f.data().cesion) throw new UserError("Está cedido");
    cobrarVenta(c, t, me, id, precio, nombre, j, e.data().alineacion, v.exists());
  });
  return precio;
}

// Acciones del mercado, con los ayudantes de la liga (c).
export function accionesMercado(c) {
  return {
    pujar: (...a) => pujar(c, ...a),
    quitarPuja: (...a) => quitarPuja(c, ...a),
    ponerEnVenta: (...a) => ponerEnVenta(c, ...a),
    responderOfertaMaquina: (...a) => responderOfertaMaquina(c, ...a),
    quitarDeVenta: (...a) => quitarDeVenta(c, ...a),
    ventaInmediata: (...a) => ventaInmediata(c, ...a),
  };
}
