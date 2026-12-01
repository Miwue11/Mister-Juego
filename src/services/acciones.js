// Acciones de los jugadores. Cada una es una transacción y deja su movimiento de dinero apuntado.
// Van atadas a una liga: accionesDe(código) devuelve las acciones de esa liga, con todas sus rutas
// dentro de ligas/{código}/… Así una acción que tarda no puede acabar escribiendo en otra liga si
// mientras tanto cambias de liga.
import { arrayRemove, arrayUnion, collection as fcol, deleteDoc, doc as fdoc, increment, runTransaction, serverTimestamp, setDoc, updateDoc } from "firebase/firestore";
import { db } from "../config/firebase.js";
import { UserError } from "../lib/errors.js";
import {
  FORMACIONES, PLANTILLA_INICIAL, clausulasCerradas, ofertaMaquinaDe, clausulaBaseDe, clausulaDe, costeSubida, devolucionBajada, validarAlineacion
} from "../../shared/reglas.js";

export function accionesDe(codigo) {
  if (!codigo) throw new Error("accionesDe: falta la liga");
  // doc(db, "juegoX", id) y collection(db, "juegoX") dentro de esta liga; doc(colección) = id automático.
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

  // ---------- Empezar ----------
  // Vacío: empiezas con el saldo inicial. Aleatorio: el árbitro sortea los 15 jugadores y los cobra
  // en su siguiente pasada (unos minutos), para que nadie pueda elegirse la plantilla desde el móvil.
  async function empezar(me, modo, j) {
    const c = j.config;
    await runTransaction(db, async t => {
      const e = await t.get(eqRef(me));
      if (e.exists()) throw new UserError("Ya has empezado");
      const ahora = Date.now();
      t.set(sRef(me), { saldo: c.saldoInicial });
      t.set(eqRef(me), {
        inicio: modo === "aleatorio" ? "aleatorio" : "vacio", pideAleatorio: modo === "aleatorio",
        creado: ahora, total: 0, jornadas: 0, cambiosUsados: 0,
        alineacion: { formacion: "4-4-2", titulares: [], banquillo: [], capitan: null }
      });
      mov(t, me, c.saldoInicial, "Saldo inicial", "inicio");
    });
  }

  // Arreglo del fallo de la plantilla aleatoria (1 dic 2026): volver a elegir una sola vez.
  const reelegir = (me, aleatorio) => updateDoc(eqRef(me), aleatorio ? { inicio: "aleatorio", pideAleatorio: true, reelegido: true } : { reelegido: true });

  // ---------- Mercado ----------
  async function pujar(me, id, cantidad, j) {
    const item = (j.mercado?.items || []).find(i => i.id === id);
    if (!item) throw new UserError("Ya no está en el mercado");
    if (item.vendedor === me) throw new UserError("Es tuyo");
    if (!j.miEquipo) throw new UserError("Primero empieza tu equipo");
    const valor = j.valorDe(id);
    if (cantidad < valor) throw new UserError("La puja mínima es su valor");
    if (cantidad > j.pujaMax) throw new UserError("Supera tu puja máxima");
    if (j.plantillaDe(me).filter(p => !p.cedidoPor).length >= j.config.maxPlantilla) throw new UserError("Tienes la plantilla llena");
    await setDoc(doc(db, "juegoPujas", `${me}__${id}`), { member: me, playerId: id, cantidad: Math.round(cantidad), ts: Date.now() });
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

  // ---------- Cláusulas ----------
  async function subirClausula(me, id, j) {
    const nombre = j.porId[id]?.n || id;
    await runTransaction(db, async t => {
      const f = await t.get(fRef(id)); const s = await t.get(sRef(me));
      const d = f.data();
      if (!d || d.dueno !== me) throw new UserError("No es tuyo");
      if (d.cesion) throw new UserError("Está cedido");
      const coste = costeSubida(d.clausulaBase, d.subidas || 0);
      if (saldoDe(s) < coste) throw new UserError("No tienes saldo para esta subida");
      t.update(fRef(id), { subidas: (d.subidas || 0) + 1, invertido: (d.invertido || 0) + coste });
      cobra(t, me, -coste, id);
      parte(t, id, { tipo: "subida", autor: me, precio: coste, delta: { [me]: -coste } });
      mov(t, me, -coste, `Subida ${(d.subidas || 0) + 1} de la cláusula de ${nombre}`, "clausula");
    });
  }

  async function bajarClausula(me, id, j) {
    const nombre = j.porId[id]?.n || id;
    await runTransaction(db, async t => {
      const f = await t.get(fRef(id));
      const d = f.data();
      if (!d || d.dueno !== me || !(d.subidas > 0)) throw new UserError("No hay subidas que bajar");
      const vuelve = devolucionBajada(d.clausulaBase, d.subidas);
      t.update(fRef(id), { subidas: d.subidas - 1, invertido: Math.max(0, (d.invertido || 0) - costeSubida(d.clausulaBase, d.subidas - 1)) });
      cobra(t, me, vuelve, id);
      parte(t, id, { tipo: "bajada", autor: me, precio: vuelve, delta: { [me]: vuelve } });
      mov(t, me, vuelve, `Bajada de la cláusula de ${nombre} (recuperas la mitad)`, "clausula");
    });
  }

  async function clausulazo(me, id, j) {
    const nombre = j.porId[id]?.n || id;
    if (!j.config.clausulasEnJornada && clausulasCerradas([j.actual, ...(j.enCurso || [])])) throw new UserError("No se puede clausular con partidos en juego");
    if (j.plantillaDe(me).filter(p => !p.cedidoPor).length >= j.config.maxPlantilla) throw new UserError("Tienes la plantilla llena");
    const valor = j.valorDe(id);
    let pagado = 0;
    await runTransaction(db, async t => {
      const f = await t.get(fRef(id));
      const d = f.data();
      if (!d || d.dueno === me) throw new UserError("No se puede");
      if (d.cesion) throw new UserError("Está cedido");
      if ((d.blindadoHasta || 0) > Date.now()) throw new UserError("Está blindado");
      const yo = await t.get(sRef(me)); const el = await t.get(eqRef(d.dueno));
      const v = await t.get(vRef(id));
      const precio = clausulaDe(d, valor, j.config);
      if (saldoDe(yo) < precio) throw new UserError("No tienes saldo para la cláusula");
      pagado = precio;
      t.set(fRef(id), { id: d.id ?? id, dueno: me, compra: precio, fecha: Date.now(), clausulaBase: clausulaBaseDe(precio, valor, j.config), subidas: 0, invertido: 0,
        blindadoHasta: Date.now() + j.config.blindajeHoras * 36e5, cesion: null, origen: "clausulazo", anterior: d.dueno });
      cobra(t, me, -precio, id);
      cobra(t, d.dueno, precio, id);
      t.update(eqRef(d.dueno), { alineacion: sinJugador(el.data()?.alineacion, id), op: String(id) });
      if (v.exists()) t.delete(vRef(id));
      parte(t, id, { tipo: "clausulazo", autor: me, otro: d.dueno, precio, delta: { [me]: -precio, [d.dueno]: precio } });
      mov(t, me, -precio, `Clausulazo: ${nombre} a ${d.dueno}`, "clausulazo");
      mov(t, d.dueno, precio, `${me} te ha clausulado a ${nombre}`, "clausulazo");
      evento(t, { tipo: "clausulazo", jugador: id, autor: me, otro: d.dueno, cantidad: precio, texto: `${me} clausula a ${nombre} de ${d.dueno} por ${fmtM(precio)}`, titulo: "¡Clausulazo!", para: [d.dueno], tab: "equipo" });
    });
    return pagado;
  }

  // ---------- Alineación ----------
  async function guardarAlineacion(me, al, plantilla, bloqueada) {
    if (bloqueada) throw new UserError("Jornada en juego: la alineación está bloqueada");
    if (!FORMACIONES.includes(al.formacion)) throw new UserError("Formación no válida");
    const err = validarAlineacion(al, plantilla);
    if (err) throw new UserError(err);
    await updateDoc(eqRef(me), { alineacion: { formacion: al.formacion, titulares: al.titulares, banquillo: al.banquillo, capitan: al.capitan || null } });
  }

  // El único cambio de la temporada con la jornada en marcha: un titular sin jugar por otro de su puesto sin jugar.
  async function cambioEnDirecto(me, numero, sale, entra, pts, comodines = 1) {
    if (pts[sale]?.empezado) throw new UserError("Su partido ya ha empezado");
    if (pts[entra]?.empezado) throw new UserError("El partido del que entra ya ha empezado");
    await runTransaction(db, async t => {
      const jr = doc(db, "juegoJornadas", String(numero));
      const js = await t.get(jr); const e = await t.get(eqRef(me)); const s = await t.get(sRef(me));
      const usados = e.data()?.cambiosUsados || 0;
      if (usados >= comodines) throw new UserError(comodines === 1 ? "Ya has usado tu comodín de la temporada" : "Ya has usado tus comodines de la temporada");
      const al = js.data()?.alineaciones?.[me];
      if (!al || js.data().cerrada) throw new UserError("No hay jornada en marcha");
      if (al.cero || saldoDe(s) < 0) throw new UserError("En negativo no puedes cambiar la alineación");
      if (!al.titulares.includes(sale) || al.titulares.includes(entra) || !al.plantilla.includes(entra)) throw new UserError("Cambio no válido");
      if (al.posiciones[sale] !== al.posiciones[entra]) throw new UserError("Tiene que ser del mismo puesto");
      const nueva = { ...al, titulares: al.titulares.map(x => (x === sale ? entra : x)), banquillo: al.banquillo.filter(x => x !== entra), capitan: al.capitan === sale ? null : al.capitan };
      t.update(jr, { [`alineaciones.${me}`]: nueva, ultimoCambio: me });
      const base = e.data()?.alineacion || {};
      t.update(eqRef(me), { cambiosUsados: usados + 1, cambio: { jornada: numero, sale, entra, ts: Date.now() },
        alineacion: { ...base, titulares: (base.titulares || []).map(x => (x === sale ? entra : x)), banquillo: (base.banquillo || []).filter(x => x !== entra), capitan: base.capitan === sale ? null : (base.capitan || null) } });
    });
  }

  // ---------- Cesiones ----------
  async function ofrecerCesion(me, id, a, dias, precio) {
    if (![3, 7, 14, 28].includes(dias)) throw new UserError("Duración no válida");
    await runTransaction(db, async t => {
      t.set(doc(collection(db, "juegoCesiones")), { de: me, a, playerId: id, dias, precio: Math.max(0, Math.round(precio)), estado: "pendiente", ts: Date.now() });
      evento(t, { tipo: "cesion-oferta", publico: false, jugador: id, autor: me, titulo: "Te ofrecen una cesión", texto: `${me} te cede un jugador ${dias} días por ${fmtM(precio)}`, para: [a], tab: "equipo" });
    });
  }

  async function responderCesion(me, ces, acepta, j) {
    const ref = doc(db, "juegoCesiones", ces.id);
    if (!acepta) return updateDoc(ref, { estado: "rechazada", resuelta: Date.now() });
    const nombre = j.porId[ces.playerId]?.n || ces.playerId;
    await runTransaction(db, async t => {
      const c = await t.get(ref); const f = await t.get(fRef(ces.playerId));
      const yo = await t.get(sRef(me)); const el = await t.get(eqRef(ces.de));
      if (c.data()?.estado !== "pendiente" || c.data().a !== me) throw new UserError("Esta cesión ya no está");
      if (f.data()?.dueno !== ces.de || f.data().cesion) throw new UserError("El jugador ya no está disponible");
      if (saldoDe(yo) < ces.precio) throw new UserError("No tienes saldo");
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

  // ---------- Ofertas entre jugadores ----------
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

  // ---------- Votaciones ----------
  async function proponer(me, { titulo, texto, cambio }, horas) {
    if (!titulo?.trim()) throw new UserError("Ponle un título");
    await runTransaction(db, async t => {
      t.set(doc(collection(db, "juegoPropuestas")), {
        autor: me, titulo: titulo.trim(), texto: (texto || "").trim(), cambio: cambio || null,
        creada: Date.now(), plazo: Date.now() + horas * 36e5, votos: { [me]: true }, estado: "abierta"
      });
      evento(t, { tipo: "propuesta", autor: me, titulo: "Nueva votación", texto: `${me} propone: ${titulo.trim()}`, tab: "votos" });
    });
  }

  const votar = (me, id, si) => updateDoc(doc(db, "juegoPropuestas", id), { [`votos.${me}`]: si, ultimoVoto: me });

  return { empezar, reelegir, pujar, quitarPuja, ponerEnVenta, responderOfertaMaquina, quitarDeVenta, ventaInmediata, subirClausula, bajarClausula, clausulazo, guardarAlineacion, cambioEnDirecto, ofrecerCesion, responderCesion, ofertar, cancelarOferta, responderOferta, proponer, votar };
}
