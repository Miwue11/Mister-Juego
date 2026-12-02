// Piezas comunes de las acciones de una liga: rutas dentro de ligas/{código}/…, cobrar y pagar sin
// leer el saldo, el «parte» que comprueban las reglas, movimientos de dinero y eventos del tablón.
import { collection as fcol, doc as fdoc, increment, serverTimestamp } from "firebase/firestore";
import { db } from "../../config/firebase.js";

// Ayudantes de las acciones atados a la liga «codigo».
export function contextoLiga(codigo) {
  if (!codigo) throw new Error("accionesDe: falta la liga");
  const doc = (base, ...partes) => (base?.type === "collection" ? fdoc(base, ...partes) : fdoc(base, "ligas", codigo, ...partes.join("/").split("/")));
  const collection = (base, ruta) => fcol(base, "ligas", codigo, ...ruta.split("/"));

  const eqRef = m => doc(db, "juegoEquipos", m);
  // El saldo de cada uno va aparte (juegoSaldos/{nombre}) y solo lo lee su dueño.
  const sRef = m => doc(db, "juegoSaldos", m);
  // Mueve d euros del saldo de m sin necesidad de leerlo (sirve también para el del otro).
  const cobra = (t, m, d, id) => t.set(sRef(m), { saldo: increment(Math.round(d)), op: String(id) }, { merge: true });
  const saldoDe = s => (s.exists() ? s.data().saldo || 0 : 0);
  const fRef = id => doc(db, "juegoFichajes", String(id));
  const vRef = id => doc(db, "juegoVentas", String(id));
  // Toda operación con dinero deja un «parte» en juegoOps/{jugador} en la misma transacción.
  // Las reglas de la base de datos lo comprueban (precio, dueño, cláusula…) y solo dejan
  // cambiar el saldo de los equipos que aparecen en él y por la cantidad exacta.
  const parte = (t, id, datos) => t.set(doc(db, "juegoOps", String(id)), { ...datos, jugador: String(id), cuando: serverTimestamp() });
  const mov = (t, member, cantidad, concepto, tipo) =>
    t.set(doc(collection(db, "juegoMovs")), { member, cantidad: Math.round(cantidad), concepto, tipo, ts: Date.now() });
  // Evento del muro (y aviso al móvil si lleva título).
  const evento = (t, e) => t.set(doc(collection(db, "juegoEventos")), { publico: true, avisado: false, ts: Date.now(), ...e });
  const fmtM = n => `${(n / 1e6).toLocaleString("es-ES", { maximumFractionDigits: 2 })} M`;
  const sinJugador = (al, id) => al ? { ...al, titulares: (al.titulares || []).filter(x => x !== id), banquillo: (al.banquillo || []).filter(x => x !== id), capitan: al.capitan === id ? null : al.capitan } : al;
  return { doc, collection, eqRef, sRef, cobra, saldoDe, fRef, vRef, parte, mov, evento, fmtM, sinJugador };
}
