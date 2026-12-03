// Cláusulas: subirla, bajarla y el clausulazo (pagar la cláusula de un rival).
import { runTransaction } from "firebase/firestore";
import { db } from "../../config/firebase.js";
import { UserError } from "../../lib/errors.js";
import { clausulasCerradas, clausulaBaseDe, clausulaDe, costeSubida, devolucionBajada } from "../../../shared/reglas.js";

// Acciones de cláusulas, con los ayudantes de la liga (c).
export function accionesClausulas(c) {
  const { eqRef, sRef, cobra, saldoDe, fRef, vRef, parte, mov, evento, fmtM, sinJugador } = c;
  // Lo que vale la cláusula antes y después del cambio (para el anuncio del inicio y el tablón).
  const anuncio = (t, me, id, j, d, subidas, nombre) => {
    const valor = j.valorDe ? j.valorDe(id) : 0;
    const antes = clausulaDe(d, valor, j.config), despues = clausulaDe({ ...d, subidas }, valor, j.config);
    evento(t, { tipo: "clausula", jugador: String(id), autor: me, antes, despues, para: [],
      texto: `${me} ${despues >= antes ? "sube" : "baja"} la cláusula de ${nombre} a ${fmtM(despues)}` });
  };

  async function subirClausula(me, id, j, anunciar = true) {
    const nombre = j.porId[id]?.n || id;
    await runTransaction(db, async t => {
      const f = await t.get(fRef(id)); const s = await t.get(sRef(me));
      const d = f.data();
      if (!d || d.dueno !== me) throw new UserError("No es tuyo");
      if (d.cesion) throw new UserError("Está cedido");
      const coste = costeSubida(d, j.valorDe(id), j.config, d.subidas || 0);
      // Se puede quedar en negativo hasta la deuda máxima (juegoSaldos.limite, del árbitro).
      if (saldoDe(s) - coste < -(+s.data()?.limite || 0)) throw new UserError("Te pasarías de tu deuda máxima");
      t.update(fRef(id), { subidas: (d.subidas || 0) + 1, invertido: (d.invertido || 0) + coste });
      cobra(t, me, -coste, id);
      parte(t, id, { tipo: "subida", autor: me, precio: coste, delta: { [me]: -coste } });
      mov(t, me, -coste, `Subida ${(d.subidas || 0) + 1} de la cláusula de ${nombre}`, "clausula");
      if (anunciar) anuncio(t, me, id, j, d, (d.subidas || 0) + 1, nombre);
    });
  }

  async function bajarClausula(me, id, j, anunciar = true) {
    const nombre = j.porId[id]?.n || id;
    await runTransaction(db, async t => {
      const f = await t.get(fRef(id));
      const d = f.data();
      if (!d || d.dueno !== me || !(d.subidas > 0)) throw new UserError("No hay subidas que bajar");
      const vuelve = devolucionBajada(d, j.valorDe(id), j.config, d.subidas);
      t.update(fRef(id), { subidas: d.subidas - 1, invertido: Math.max(0, (d.invertido || 0) - costeSubida(d, j.valorDe(id), j.config, d.subidas - 1)) });
      cobra(t, me, vuelve, id);
      parte(t, id, { tipo: "bajada", autor: me, precio: vuelve, delta: { [me]: vuelve } });
      mov(t, me, vuelve, `Bajada de la cláusula de ${nombre} (recuperas la mitad)`, "clausula");
      if (anunciar) anuncio(t, me, id, j, d, d.subidas - 1, nombre);
    });
  }

  async function clausulazo(me, id, j) {
    const nombre = j.porId[id]?.n || id;
    if (!j.config.clausulasEnJornada && clausulasCerradas(j.jornadasClausulas)) throw new UserError("Clausulazos cerrados las 24 h antes de que empiece la jornada");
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
  // Llevar la cláusula a un número de subidas: un paso por transacción (así lo comprueban las reglas)
  // y un solo anuncio en la actividad, con el último paso.
  async function cambiarClausula(me, id, j, desde, hasta) {
    for (let n = desde; n < hasta; n++) await subirClausula(me, id, j, n === hasta - 1);
    for (let n = desde; n > hasta; n--) await bajarClausula(me, id, j, n === hasta + 1);
  }
  return { subirClausula, bajarClausula, cambiarClausula, clausulazo };
}
