// Acciones de los jugadores. Cada una es una transacción y deja su movimiento de dinero apuntado.
import { arrayRemove, arrayUnion, deleteDoc, runTransaction, setDoc, updateDoc } from "firebase/firestore";
import { collection, doc } from "../lib/liga.js";
import { db } from "../config/firebase.js";
import { UserError } from "../lib/errors.js";
import {
  FORMACIONES, PLANTILLA_INICIAL, jornadaEnJuego, ofertaMaquinaDe, clausulaBaseDe, clausulaDe, costeSubida, devolucionBajada, validarAlineacion
} from "../../shared/reglas.js";

const eqRef = m => doc(db, "juegoEquipos", m);
const fRef = id => doc(db, "juegoFichajes", id);
const mov = (t, member, cantidad, concepto, tipo) =>
  t.set(doc(collection(db, "juegoMovs")), { member, cantidad: Math.round(cantidad), concepto, tipo, ts: Date.now() });
// Evento del muro (y aviso al móvil si lleva título).
const evento = (t, e) => t.set(doc(collection(db, "juegoEventos")), { publico: true, avisado: false, ts: Date.now(), ...e });
const fmtM = n => `${(n / 1e6).toLocaleString("es-ES", { maximumFractionDigits: 2 })} M`;
const sinJugador = (al, id) => al ? { ...al, titulares: (al.titulares || []).filter(x => x !== id), banquillo: (al.banquillo || []).filter(x => x !== id), capitan: al.capitan === id ? null : al.capitan } : al;

// ---------- Empezar ----------
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

export async function empezar(me, modo, j) {
  const { config: c, pool, fichajes, mercado, valorDe } = j;
  let elegidos = [];
  if (modo === "aleatorio") {
    const ocupados = new Set([...Object.keys(fichajes), ...(mercado?.items || []).map(i => i.id)]);
    for (let intento = 0; intento < 20; intento++) {
      elegidos = [];
      for (const [pos, n] of Object.entries(PLANTILLA_INICIAL)) {
        const op = shuffle(pool.filter(p => p.pos === +pos && !ocupados.has(p.id) && p.v >= 3e5 && p.v <= 4e6));
        elegidos.push(...op.slice(0, n));
      }
      const total = elegidos.reduce((a, p) => a + valorDe(p.id), 0);
      if (elegidos.length === 15 && total <= c.saldoInicial * 0.7) break;
    }
    if (elegidos.length !== 15) throw new UserError("No hay jugadores libres suficientes");
  }
  const total = elegidos.reduce((a, p) => a + valorDe(p.id), 0);
  const titulares = [];
  const by = pos => elegidos.filter(p => p.pos === pos).sort((a, b) => (b.avg || 0) - (a.avg || 0));
  const need = { 1: 1, 2: 4, 3: 4, 4: 2 };
  for (const pos of [1, 2, 3, 4]) titulares.push(...by(pos).slice(0, need[pos]).map(p => p.id));
  const banquillo = elegidos.filter(p => !titulares.includes(p.id)).slice(0, 5).map(p => p.id);
  await runTransaction(db, async t => {
    const e = await t.get(eqRef(me));
    if (e.exists() && e.data().inicio) throw new UserError("Ya has empezado");
    for (const p of elegidos) if ((await t.get(fRef(p.id))).exists()) throw new UserError("Algún jugador acaba de ser fichado. Vuelve a intentarlo");
    const ahora = Date.now();
    for (const p of elegidos) {
      const v = valorDe(p.id);
      t.set(fRef(p.id), { id: p.id, dueno: me, compra: v, fecha: ahora, clausulaBase: clausulaBaseDe(v, v), subidas: 0, invertido: 0, blindadoHasta: 0, cesion: null, origen: "inicial" });
    }
    t.set(eqRef(me), {
      saldo: c.saldoInicial - total, inicio: modo, creado: ahora, total: 0, jornadas: 0, cambiosUsados: 0,
      alineacion: { formacion: "4-4-2", titulares, banquillo, capitan: titulares[titulares.length - 1] || null }
    });
    mov(t, me, c.saldoInicial, "Saldo inicial", "inicio");
    if (total) mov(t, me, -total, `Plantilla aleatoria (${elegidos.length} jugadores)`, "inicio");
  });
}

// ---------- Mercado ----------
export async function pujar(me, id, cantidad, j) {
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

export const quitarPuja = (me, id) => deleteDoc(doc(db, "juegoPujas", `${me}__${id}`));

// Poner en venta: la liga hace una oferta (su valor o ±5 % según la liga); se cobra al cierre si la aceptas.
export async function ponerEnVenta(me, id, j) {
  const oferta = { cantidad: ofertaMaquinaDe(j.valorDe(id), j.config.ofertaMaquina), ts: Date.now(), estado: "pendiente" };
  await runTransaction(db, async t => {
    const f = await t.get(fRef(id));
    if (!f.exists() || f.data().dueno !== me) throw new UserError("No es tuyo");
    if (f.data().cesion) throw new UserError("Está cedido");
    const m = await t.get(doc(db, "juego/mercado"));
    const items = m.data()?.items || [];
    if (items.some(i => i.id === id)) throw new UserError("Ya está en venta");
    t.update(doc(db, "juego/mercado"), { items: [...items, { id, desde: Date.now(), hasta: null, vendedor: me, oferta }] });
  });
}

// Aceptar o rechazar la oferta de la liga por un jugador tuyo en venta.
export async function responderOfertaMaquina(me, id, acepta) {
  await runTransaction(db, async t => {
    const m = await t.get(doc(db, "juego/mercado"));
    const items = m.data()?.items || [];
    const it = items.find(i => i.id === id && i.vendedor === me);
    if (!it?.oferta) throw new UserError("Esa oferta ya no está");
    t.update(doc(db, "juego/mercado"), { items: items.map(i => (i === it ? { ...i, oferta: { ...i.oferta, estado: acepta ? "aceptada" : "rechazada", resuelta: Date.now() } } : i)) });
  });
}

export async function quitarDeVenta(me, id) {
  await runTransaction(db, async t => {
    const m = await t.get(doc(db, "juego/mercado"));
    const items = m.data()?.items || [];
    t.update(doc(db, "juego/mercado"), { items: items.filter(i => !(i.id === id && i.vendedor === me)) });
  });
}

export async function ventaInmediata(me, id, j) {
  if (!j.config.ventaInmediata) throw new UserError("La venta inmediata está desactivada");
  const precio = Math.round(j.valorDe(id) * j.config.ventaPct / 100);
  const nombre = j.porId[id]?.n || id;
  await runTransaction(db, async t => {
    const f = await t.get(fRef(id));
    const e = await t.get(eqRef(me));
    const m = await t.get(doc(db, "juego/mercado"));
    if (!f.exists() || f.data().dueno !== me) throw new UserError("No es tuyo");
    if (f.data().cesion) throw new UserError("Está cedido");
    t.delete(fRef(id));
    t.update(eqRef(me), { saldo: (e.data().saldo || 0) + precio, alineacion: sinJugador(e.data().alineacion, id) });
    if (m.exists()) t.update(doc(db, "juego/mercado"), { items: (m.data().items || []).filter(i => !(i.id === id && i.vendedor === me)) });
    mov(t, me, precio, `Venta inmediata de ${nombre} (${j.config.ventaPct} %)`, "venta");
    evento(t, { tipo: "venta", jugador: id, autor: me, cantidad: precio, texto: `${me} vende a ${nombre} a la máquina por ${fmtM(precio)}`, para: [] });
  });
  return precio;
}

// ---------- Cláusulas ----------
export async function subirClausula(me, id, j) {
  const nombre = j.porId[id]?.n || id;
  await runTransaction(db, async t => {
    const f = await t.get(fRef(id)); const e = await t.get(eqRef(me));
    const d = f.data();
    if (!d || d.dueno !== me) throw new UserError("No es tuyo");
    if (d.cesion) throw new UserError("Está cedido");
    const coste = costeSubida(d.clausulaBase, d.subidas || 0);
    if ((e.data().saldo || 0) < coste) throw new UserError("No tienes saldo para esta subida");
    t.update(fRef(id), { subidas: (d.subidas || 0) + 1, invertido: (d.invertido || 0) + coste });
    t.update(eqRef(me), { saldo: e.data().saldo - coste });
    mov(t, me, -coste, `Subida ${(d.subidas || 0) + 1} de la cláusula de ${nombre}`, "clausula");
  });
}

export async function bajarClausula(me, id, j) {
  const nombre = j.porId[id]?.n || id;
  await runTransaction(db, async t => {
    const f = await t.get(fRef(id)); const e = await t.get(eqRef(me));
    const d = f.data();
    if (!d || d.dueno !== me || !(d.subidas > 0)) throw new UserError("No hay subidas que bajar");
    const vuelve = devolucionBajada(d.clausulaBase, d.subidas);
    t.update(fRef(id), { subidas: d.subidas - 1, invertido: Math.max(0, (d.invertido || 0) - costeSubida(d.clausulaBase, d.subidas - 1)) });
    t.update(eqRef(me), { saldo: (e.data().saldo || 0) + vuelve });
    mov(t, me, vuelve, `Bajada de la cláusula de ${nombre} (recuperas la mitad)`, "clausula");
  });
}

export async function clausulazo(me, id, j) {
  const nombre = j.porId[id]?.n || id;
  if (jornadaEnJuego(j.actual?.partidos)) throw new UserError("No se puede clausular con la jornada en juego");
  if (j.plantillaDe(me).filter(p => !p.cedidoPor).length >= j.config.maxPlantilla) throw new UserError("Tienes la plantilla llena");
  const valor = j.valorDe(id);
  let pagado = 0;
  await runTransaction(db, async t => {
    const f = await t.get(fRef(id));
    const d = f.data();
    if (!d || d.dueno === me) throw new UserError("No se puede");
    if (d.cesion) throw new UserError("Está cedido");
    if ((d.blindadoHasta || 0) > Date.now()) throw new UserError("Está blindado");
    const yo = await t.get(eqRef(me)); const el = await t.get(eqRef(d.dueno));
    const m = await t.get(doc(db, "juego/mercado"));
    const precio = clausulaDe(d, valor);
    if ((yo.data()?.saldo || 0) < precio) throw new UserError("No tienes saldo para la cláusula");
    pagado = precio;
    t.set(fRef(id), { id, dueno: me, compra: precio, fecha: Date.now(), clausulaBase: clausulaBaseDe(precio, valor), subidas: 0, invertido: 0,
      blindadoHasta: Date.now() + j.config.blindajeHoras * 36e5, cesion: null, origen: "clausulazo", anterior: d.dueno });
    t.update(eqRef(me), { saldo: yo.data().saldo - precio });
    t.update(eqRef(d.dueno), { saldo: (el.data()?.saldo || 0) + precio, alineacion: sinJugador(el.data()?.alineacion, id) });
    if (m.exists()) t.update(doc(db, "juego/mercado"), { items: (m.data().items || []).filter(i => i.id !== id) });
    mov(t, me, -precio, `Clausulazo: ${nombre} a ${d.dueno}`, "clausulazo");
    mov(t, d.dueno, precio, `${me} te ha clausulado a ${nombre}`, "clausulazo");
    evento(t, { tipo: "clausulazo", jugador: id, autor: me, otro: d.dueno, cantidad: precio, texto: `${me} clausula a ${nombre} de ${d.dueno} por ${fmtM(precio)}`, titulo: "¡Clausulazo!", para: [d.dueno], tab: "equipo" });
  });
  return pagado;
}

// ---------- Alineación ----------
export async function guardarAlineacion(me, al, plantilla, bloqueada) {
  if (bloqueada) throw new UserError("Jornada en juego: la alineación está bloqueada");
  if (!FORMACIONES.includes(al.formacion)) throw new UserError("Formación no válida");
  const err = validarAlineacion(al, plantilla);
  if (err) throw new UserError(err);
  await updateDoc(eqRef(me), { alineacion: { formacion: al.formacion, titulares: al.titulares, banquillo: al.banquillo, capitan: al.capitan || null } });
}

// El único cambio de la temporada con la jornada en marcha: un titular sin jugar por otro de su puesto sin jugar.
export async function cambioEnDirecto(me, numero, sale, entra, pts) {
  if (pts[sale]?.empezado) throw new UserError("Su partido ya ha empezado");
  if (pts[entra]?.empezado) throw new UserError("El partido del que entra ya ha empezado");
  await runTransaction(db, async t => {
    const jr = doc(db, "juegoJornadas", String(numero));
    const js = await t.get(jr); const e = await t.get(eqRef(me));
    if ((e.data()?.cambiosUsados || 0) >= 1) throw new UserError("Ya has usado tu comodín de la temporada");
    const al = js.data()?.alineaciones?.[me];
    if (!al || js.data().cerrada) throw new UserError("No hay jornada en marcha");
    if (al.cero || (e.data()?.saldo || 0) < 0) throw new UserError("En negativo no puedes cambiar la alineación");
    if (!al.titulares.includes(sale) || al.titulares.includes(entra) || !al.plantilla.includes(entra)) throw new UserError("Cambio no válido");
    if (al.posiciones[sale] !== al.posiciones[entra]) throw new UserError("Tiene que ser del mismo puesto");
    const nueva = { ...al, titulares: al.titulares.map(x => (x === sale ? entra : x)), banquillo: al.banquillo.filter(x => x !== entra), capitan: al.capitan === sale ? null : al.capitan };
    t.update(jr, { [`alineaciones.${me}`]: nueva });
    const base = e.data()?.alineacion || {};
    t.update(eqRef(me), { cambiosUsados: 1, cambio: { jornada: numero, sale, entra, ts: Date.now() },
      alineacion: { ...base, titulares: (base.titulares || []).map(x => (x === sale ? entra : x)), banquillo: (base.banquillo || []).filter(x => x !== entra), capitan: base.capitan === sale ? null : (base.capitan || null) } });
  });
}

// ---------- Cesiones ----------
export async function ofrecerCesion(me, id, a, dias, precio) {
  if (![3, 7, 14, 28].includes(dias)) throw new UserError("Duración no válida");
  await runTransaction(db, async t => {
    t.set(doc(collection(db, "juegoCesiones")), { de: me, a, playerId: id, dias, precio: Math.max(0, Math.round(precio)), estado: "pendiente", ts: Date.now() });
    evento(t, { tipo: "cesion-oferta", publico: false, jugador: id, autor: me, titulo: "Te ofrecen una cesión", texto: `${me} te cede un jugador ${dias} días por ${fmtM(precio)}`, para: [a], tab: "equipo" });
  });
}

export async function responderCesion(me, ces, acepta, j) {
  const ref = doc(db, "juegoCesiones", ces.id);
  if (!acepta) return updateDoc(ref, { estado: "rechazada", resuelta: Date.now() });
  const nombre = j.porId[ces.playerId]?.n || ces.playerId;
  await runTransaction(db, async t => {
    const c = await t.get(ref); const f = await t.get(fRef(ces.playerId));
    const yo = await t.get(eqRef(me)); const el = await t.get(eqRef(ces.de));
    if (c.data()?.estado !== "pendiente" || c.data().a !== me) throw new UserError("Esta cesión ya no está");
    if (f.data()?.dueno !== ces.de || f.data().cesion) throw new UserError("El jugador ya no está disponible");
    if ((yo.data()?.saldo || 0) < ces.precio) throw new UserError("No tienes saldo");
    t.update(fRef(ces.playerId), { cesion: { a: me, desde: Date.now(), hasta: Date.now() + ces.dias * 864e5 } });
    t.update(eqRef(me), { saldo: yo.data().saldo - ces.precio });
    t.update(eqRef(ces.de), { saldo: (el.data()?.saldo || 0) + ces.precio, alineacion: sinJugador(el.data()?.alineacion, ces.playerId) });
    t.update(ref, { estado: "aceptada", resuelta: Date.now() });
    evento(t, { tipo: "cesion", jugador: ces.playerId, autor: me, otro: ces.de, cantidad: ces.precio, texto: `${ces.de} cede a ${nombre} a ${me} (${ces.dias} días)`, titulo: "Cesión aceptada", para: [ces.de], tab: "equipo" });
    if (ces.precio) { mov(t, me, -ces.precio, `Cesión de ${nombre} (${ces.dias} días)`, "cesion"); mov(t, ces.de, ces.precio, `Cedes a ${nombre} a ${me}`, "cesion"); }
  });
}

// ---------- Ofertas entre jugadores ----------
export async function ofertar(me, id, cantidad, j) {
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

export const cancelarOferta = id => updateDoc(doc(db, "juegoOfertas", id), { estado: "cancelada", resuelta: Date.now() });

export async function responderOferta(me, of, acepta, j) {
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
  await runTransaction(db, async t => {
    const o = await t.get(ref); const f = await t.get(fRef(of.playerId));
    const yo = await t.get(eqRef(me)); const el = await t.get(eqRef(of.de));
    const m = await t.get(doc(db, "juego/mercado"));
    if (o.data()?.estado !== "pendiente") throw new UserError("Esta oferta ya no está");
    if (f.data()?.dueno !== me || f.data().cesion) throw new UserError("El jugador ya no está disponible");
    if ((el.data()?.saldo || 0) < of.cantidad) throw new UserError(`${of.de} ya no tiene saldo para pagarlo`);
    t.set(fRef(of.playerId), { id: of.playerId, dueno: of.de, compra: of.cantidad, fecha: Date.now(), clausulaBase: clausulaBaseDe(of.cantidad, valor), subidas: 0, invertido: 0,
      blindadoHasta: Date.now() + j.config.blindajeHoras * 36e5, cesion: null, origen: "oferta", anterior: me });
    t.update(eqRef(me), { saldo: (yo.data()?.saldo || 0) + of.cantidad, alineacion: sinJugador(yo.data()?.alineacion, of.playerId) });
    t.update(eqRef(of.de), { saldo: el.data().saldo - of.cantidad });
    if (m.exists()) t.update(doc(db, "juego/mercado"), { items: (m.data().items || []).filter(i => i.id !== of.playerId) });
    t.update(ref, { estado: "aceptada", resuelta: Date.now() });
    mov(t, of.de, -of.cantidad, `Compra de ${nombre} a ${me}`, "oferta");
    mov(t, me, of.cantidad, `Venta de ${nombre} a ${of.de}`, "oferta");
    evento(t, { tipo: "traspaso", jugador: of.playerId, autor: me, otro: of.de, cantidad: of.cantidad, texto: `${me} vende a ${nombre} a ${of.de} por ${fmtM(of.cantidad)}`, titulo: "Oferta aceptada", para: [of.de], tab: "equipo" });
  });
}

// ---------- Votaciones ----------
export async function proponer(me, { titulo, texto, cambio }, horas) {
  if (!titulo?.trim()) throw new UserError("Ponle un título");
  await runTransaction(db, async t => {
    t.set(doc(collection(db, "juegoPropuestas")), {
      autor: me, titulo: titulo.trim(), texto: (texto || "").trim(), cambio: cambio || null,
      creada: Date.now(), plazo: Date.now() + horas * 36e5, votos: { [me]: true }, estado: "abierta"
    });
    evento(t, { tipo: "propuesta", autor: me, titulo: "Nueva votación", texto: `${me} propone: ${titulo.trim()}`, tab: "votos" });
  });
}

export const votar = (me, id, si) => updateDoc(doc(db, "juegoPropuestas", id), { [`votos.${me}`]: si });

