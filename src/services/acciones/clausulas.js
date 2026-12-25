// Cláusulas: subirla, bajarla y el clausulazo (pagar la cláusula de un rival).
import { runTransaction } from "firebase/firestore";
import { db } from "../../config/firebase.js";
import { UserError } from "../../lib/errors.js";
import { clausulasCerradas, onceSinFijar, clausulaBaseDe, clausulaDe, costeSubida, devolucionBajada, puedePagar } from "../../../shared/reglas.js";

// Anuncio del cambio de cláusula (antes y después) para el inicio y el tablón.
function anuncio(c, t, me, id, j, d, subidas, nombre) {
  const valor = j.valorDe ? j.valorDe(id) : 0;
  const antes = clausulaDe(d, valor, j.config), despues = clausulaDe({ ...d, subidas }, valor, j.config);
  c.evento(t, { tipo: "clausula", jugador: String(id), autor: me, antes, despues, para: [],
    texto: `${me} ${despues >= antes ? "sube" : "baja"} la cláusula de ${nombre} a ${c.fmtM(despues)}` });
}

// Comprueba que puede subir la cláusula (suyo, no cedido, dentro de la deuda máxima) y devuelve su coste.
function costeDeSubir(c, d, s, me, id, j) {
  if (!d || d.dueno !== me) throw new UserError("No es tuyo");
  if (d.cesion) throw new UserError("Está cedido");
  const coste = costeSubida(d, j.valorDe(id), j.config, d.subidas || 0);
  // Se puede quedar en negativo hasta la deuda máxima (juegoSaldos.limite, del árbitro).
  if (!puedePagar(c.saldoDe(s), coste, s.data()?.limite)) throw new UserError("Te pasarías de tu deuda máxima");
  return coste;
}

async function subirClausula(c, me, id, j, anunciar = true) {
  const nombre = j.porId[id]?.n || id;
  await runTransaction(db, async t => {
    const f = await t.get(c.fRef(id)); const s = await t.get(c.sRef(me));
    const d = f.data();
    const coste = costeDeSubir(c, d, s, me, id, j);
    t.update(c.fRef(id), { subidas: (d.subidas || 0) + 1, invertido: (d.invertido || 0) + coste });
    c.cobra(t, me, -coste, id);
    c.parte(t, id, { tipo: "subida", autor: me, precio: coste, delta: { [me]: -coste } });
    c.mov(t, me, -coste, `Subida ${(d.subidas || 0) + 1} de la cláusula de ${nombre}`, "clausula");
    if (anunciar) anuncio(c, t, me, id, j, d, (d.subidas || 0) + 1, nombre);
  });
}

async function bajarClausula(c, me, id, j, anunciar = true) {
  const nombre = j.porId[id]?.n || id;
  await runTransaction(db, async t => {
    const f = await t.get(c.fRef(id));
    const d = f.data();
    if (!d || d.dueno !== me || !(d.subidas > 0)) throw new UserError("No hay subidas que bajar");
    const vuelve = devolucionBajada(d, j.valorDe(id), j.config, d.subidas);
    t.update(c.fRef(id), { subidas: d.subidas - 1, invertido: Math.max(0, (d.invertido || 0) - costeSubida(d, j.valorDe(id), j.config, d.subidas - 1)) });
    c.cobra(t, me, vuelve, id);
    c.parte(t, id, { tipo: "bajada", autor: me, precio: vuelve, delta: { [me]: vuelve } });
    c.mov(t, me, vuelve, `Bajada de la cláusula de ${nombre} (recuperas la mitad)`, "clausula");
    if (anunciar) anuncio(c, t, me, id, j, d, d.subidas - 1, nombre);
  });
}

// Antes de la transacción: ¿está abierto el clausulazo y hay hueco en la plantilla?
function comprobarClausulazo(me, j) {
  if (!j.config.clausulasEnJornada && clausulasCerradas(j.jornadasClausulas)) throw new UserError("Clausulazos cerrados las 24 h antes de que empiece la jornada");
  if (j.plantillaDe(me).filter(p => !p.cedidoPor).length >= j.config.maxPlantilla) throw new UserError("Tienes la plantilla llena");
}

// Con la jornada empezada y los onces sin fijar: de quién era el jugador al empezar y qué puesto tenía, para que el árbitro
// pueda fijar el once de su dueño aunque pase tarde. Si ya lo habían clausulado en ese rato, vale lo apuntado entonces.
function alInicio(d, id, al, cierreOnce) {
  if (!onceSinFijar(cierreOnce)) return null;
  if (d.alInicio && d.fecha >= cierreOnce) return d.alInicio;
  const puesto = ["titulares", "banquillo"].find(k => (al?.[k] || []).includes(id)) || null;
  return { de: d.dueno, puesto, capitan: al?.capitan === id };
}

// Dentro de la transacción: el jugador pasa a `me`, se mueve el dinero y se avisa. Devuelve el precio.
async function traspasarPorClausula(c, t, me, id, j, nombre) {
  const valor = j.valorDe(id);
  const d = (await t.get(c.fRef(id))).data();
  if (!d || d.dueno === me) throw new UserError("No se puede");
  if (d.cesion) throw new UserError("Está cedido");
  if ((d.blindadoHasta || 0) > Date.now()) throw new UserError("Está blindado");
  const yo = await t.get(c.sRef(me)); const el = await t.get(c.eqRef(d.dueno));
  const v = await t.get(c.vRef(id));
  const precio = clausulaDe(d, valor, j.config);
  // Vale quedarse en negativo: el tope es la deuda máxima (la puja máxima), no el saldo.
  if (!puedePagar(c.saldoDe(yo), precio, yo.data()?.limite)) throw new UserError("Te pasarías de tu deuda máxima");
  const inicio = alInicio(d, id, el.data()?.alineacion, j.arbitro?.cierreOnce);
  t.set(c.fRef(id), { id: d.id ?? id, dueno: me, compra: precio, fecha: Date.now(), clausulaBase: clausulaBaseDe(precio, valor, j.config), subidas: 0, invertido: 0,
    blindadoHasta: Date.now() + j.config.blindajeHoras * 36e5, cesion: null, origen: "clausulazo", anterior: d.dueno, ...(inicio ? { alInicio: inicio } : {}) });
  c.cobra(t, me, -precio, id);
  c.cobra(t, d.dueno, precio, id);
  t.update(c.eqRef(d.dueno), { alineacion: c.sinJugador(el.data()?.alineacion, id), op: String(id) });
  if (v.exists()) t.delete(c.vRef(id));
  c.parte(t, id, { tipo: "clausulazo", autor: me, otro: d.dueno, precio, delta: { [me]: -precio, [d.dueno]: precio } });
  c.mov(t, me, -precio, `Clausulazo: ${nombre} a ${d.dueno}`, "clausulazo");
  c.mov(t, d.dueno, precio, `${me} te ha clausulado a ${nombre}`, "clausulazo");
  c.evento(t, { tipo: "clausulazo", jugador: id, autor: me, otro: d.dueno, cantidad: precio, texto: `${me} clausula a ${nombre} de ${d.dueno} por ${c.fmtM(precio)}`, titulo: "¡Clausulazo!", para: [d.dueno], tab: "equipo" });
  return precio;
}

async function clausulazo(c, me, id, j) {
  const nombre = j.porId[id]?.n || id;
  comprobarClausulazo(me, j);
  return runTransaction(db, t => traspasarPorClausula(c, t, me, id, j, nombre));
}

// Llevar la cláusula a un número de subidas: un paso por transacción (así lo comprueban las reglas)
// y un solo anuncio en la actividad, con el último paso.
async function cambiarClausula(c, me, id, j, desde, hasta) {
  for (let n = desde; n < hasta; n++) await subirClausula(c, me, id, j, n === hasta - 1);
  for (let n = desde; n > hasta; n--) await bajarClausula(c, me, id, j, n === hasta + 1);
}

// Acciones de cláusulas, con los ayudantes de la liga (c).
export function accionesClausulas(c) {
  return {
    subirClausula: (...a) => subirClausula(c, ...a),
    bajarClausula: (...a) => bajarClausula(c, ...a),
    cambiarClausula: (...a) => cambiarClausula(c, ...a),
    clausulazo: (...a) => clausulazo(c, ...a)
  };
}
