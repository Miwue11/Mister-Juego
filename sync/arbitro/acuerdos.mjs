// Acuerdos entre jugadores y liga: cesiones, ofertas que caducan y votaciones.
import {
  cfg, clausulaBaseDe, opcionValida, puedePagar, resultadoVoto
} from "../../shared/reglas.js";
import { Caja, fmtM, idDeFicha, log, now, plantillaDe, quitarDeAlineacion, valorDe } from "./base.mjs";

// ---------- Cesiones ----------
export async function cesiones(db, s) {
  const caja = new Caja(db);
  for (const [id, f] of Object.entries(s.fichajes)) {
    if (!f.cesion || f.cesion.hasta > now) continue;
    await quitarDeAlineacion(caja, s, f.cesion.a, id);
    await caja.op(b => b.update(db.doc("juegoFichajes/" + id), { cesion: null }));
    log(`Fin de la cesión de ${id}`);
    f.cesion = null;
  }
  await caja.flush();
  await cesionesPendientes(db, s);
}

// Las cesiones sin contestar caducan como las ofertas, y también si el jugador ya no es de quien lo cedía o está cedido.
async function cesionesPendientes(db, s) {
  const horas = cfg(s.config).ofertaHoras;
  const pend = (await db.collection("juegoCesiones").where("estado", "==", "pendiente").get()).docs;
  for (const d of pend) {
    const c = d.data(), f = s.fichajes[String(c.playerId)];
    if (now - (c.ts || 0) > horas * 36e5 || !f || f.dueno !== c.de || f.cesion) await d.ref.update({ estado: "caducada", resuelta: now });
  }
}

// ---------- Ofertas entre jugadores: caducan a las 72 h (o lo que diga la liga) ----------
export async function ofertas(db, s) {
  const horas = cfg(s?.config).ofertaHoras;
  const pend = (await db.collection("juegoOfertas").where("estado", "==", "pendiente").get()).docs;
  for (const d of pend) if (now - (d.data().ts || 0) > horas * 36e5) await d.ref.update({ estado: "caducada", resuelta: now });
}

// ---------- Ofertas aceptadas: se completan en el cierre del mercado ----------
// Las ofertas que el dueño ha aceptado («acordadas») se ejecutan aquí, antes de resolver las pujas, por orden
// de aceptación. Al comprador ya se le retiró el dinero al aceptarla («reservada»): aquí solo cobra el vendedor.
// Si el jugador ya no es del vendedor (o está cedido) o el comprador tiene la plantilla llena, la oferta queda
// «fallida», se le devuelve el dinero al comprador y se avisa a los dos. Devuelve los ids traspasados.
export async function ofertasAcordadas(db, s, caja) {
  const c = cfg(s.config);
  const acordadas = (await db.collection("juegoOfertas").where("estado", "==", "acordada").get()).docs
    .map(d => ({ ref: d.ref, id: d.id, ...d.data() })).sort((a, b) => (a.acordada || 0) - (b.acordada || 0));
  const hechos = [];
  for (const o of acordadas) {
    const id = String(o.playerId), f = s.fichajes[id], comprador = s.equipos[o.de];
    const nombre = s.poolById[id]?.n || id;
    const motivo = !f || f.dueno !== o.a ? "el jugador ya no es suyo" : f.cesion ? "el jugador está cedido"
      : !comprador ? "el comprador ya no está en la liga" : !o.reservada && !puedePagar(comprador.saldo, o.cantidad, comprador.limite) ? "al comprador no le llega el dinero"
      : plantillaDe(s, o.de).length >= c.maxPlantilla ? "el comprador tiene la plantilla llena" : null;
    if (motivo) {
      await caja.op(b => b.update(o.ref, { estado: "fallida", motivo, resuelta: now }));
      if (o.reservada && comprador) {
        comprador.saldo = (+comprador.saldo || 0) + o.cantidad;
        await caja.mov(o.de, o.cantidad, `Devuelto: no se completó la compra de ${nombre}`, "oferta");
      }
      await caja.evento({ tipo: "oferta-no", publico: false, autor: o.a, titulo: "Oferta sin completar", texto: `La venta de ${nombre} no se ha completado: ${motivo}`, para: [o.a, o.de], tab: "equipo" });
      log(`Oferta ${o.id} fallida: ${motivo}`);
      continue;
    }
    await quitarDeAlineacion(caja, s, o.a, id);
    const nuevo = { id: idDeFicha(f, id), dueno: o.de, compra: o.cantidad, fecha: now, clausulaBase: clausulaBaseDe(o.cantidad, valorDe(s, id), c),
      subidas: 0, invertido: 0, blindadoHasta: now + c.blindajeHoras * 36e5, cesion: null, origen: "oferta", anterior: o.a };
    s.fichajes[id] = nuevo;
    s.equipos[o.a].saldo = (+s.equipos[o.a]?.saldo || 0) + o.cantidad;
    await caja.op(b => b.set(db.doc("juegoFichajes/" + id), nuevo));
    // Ofertas aceptadas antes de la reserva (no se le retiró el dinero al aceptarlas): se cobra ahora.
    if (!o.reservada) {
      comprador.saldo = (+comprador.saldo || 0) - o.cantidad;
      await caja.mov(o.de, -o.cantidad, `Compra de ${nombre} a ${o.a}`, "oferta");
    }
    await caja.mov(o.a, o.cantidad, `Venta de ${nombre} a ${o.de}`, "oferta");
    await caja.op(b => b.update(o.ref, { estado: "aceptada", resuelta: now }));
    // Si estaba en venta, sale del mercado; y las demás ofertas por él ya no tienen sentido.
    if (s.ventas?.[id]) { await caja.op(b => b.delete(db.doc("juegoVentas/" + id))); delete s.ventas[id]; }
    const pend = (await db.collection("juegoOfertas").where("playerId", "==", o.playerId).where("estado", "==", "pendiente").get()).docs;
    for (const d of pend) await caja.op(b => b.update(d.ref, { estado: "caducada", resuelta: now }));
    await caja.evento({ tipo: "traspaso", jugador: id, autor: o.a, otro: o.de, cantidad: o.cantidad, texto: `${o.a} vende a ${nombre} a ${o.de} por ${fmtM(o.cantidad)}`,
      titulo: "Traspaso completado", para: [o.a, o.de], tab: "equipo" });
    log(`Oferta ${o.id} completada`);
    hechos.push(id);
  }
  return hechos;
}

// ---------- Votaciones ----------
export async function votaciones(db, s) {
  const c = cfg(s.config);
  const abiertas = (await db.collection("juegoPropuestas").where("estado", "==", "abierta").get()).docs;
  for (const d of abiertas) {
    const p = d.data();
    const r = resultadoVoto(p, now, s.miembros);
    if (!r) continue;
    const upd = { estado: r, resuelta: now };
    const valorOk = p.cambio ? opcionValida(p.cambio.clave, p.cambio.valor) : null;
    if (r === "aprobada" && p.cambio && valorOk !== null) {
      await db.doc("juego/config").set({ [p.cambio.clave]: valorOk }, { merge: true });
      upd.aplicada = true;
    } else if (r === "aprobada") upd.paraArbitro = true;
    await d.ref.update(upd);
    await db.collection("juegoEventos").add({ tipo: "voto", publico: true, avisado: false, ts: now, para: [...s.miembros],
      titulo: r === "aprobada" ? "Propuesta aprobada" : "Propuesta rechazada", texto: p.titulo, tab: "votos" });
    log(`Propuesta de la liga: ${r}`);
  }
}
