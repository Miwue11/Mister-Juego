// Lo común del árbitro: hora de la pasada, carga de la liga, caja de escrituras y ayudas de valor.
import admin from "firebase-admin";
import { valorJuego, primerPartido, jornadasVivas, sinJugador } from "../../shared/reglas.js";

export const FV = admin.firestore.FieldValue;
export const MERCADO_V = 3;
export let now = Date.now();
// La guardia del árbitro dura varios minutos: refresca la hora antes de cada vuelta.
export const tick = () => (now = Date.now());
export const log = (...a) => console.log(...a);


// El saldo antes iba dentro del equipo (y lo podía leer cualquiera de la liga). Ahora va en
// juegoSaldos/{nombre}, que solo lee su dueño. Si queda saldo en un equipo, se pasa allí.
export async function pasarSaldos(db, docsEquipos) {
  for (const d of docsEquipos) {
    if (!("saldo" in d.data())) continue;
    await db.raiz.runTransaction(async t => {
      const e = await t.get(d.ref);
      if (!e.exists || !("saldo" in e.data())) return;
      const sr = db.doc("juegoSaldos/" + d.id);
      const sv = await t.get(sr);
      t.set(sr, { saldo: (sv.exists ? +sv.data().saldo || 0 : 0) + (+e.data().saldo || 0) }, { merge: true });
      t.update(d.ref, { saldo: FV.delete() });
    });
    log("Un saldo pasado a privado");
  }
}

// Onces preparados para la jornada siguiente (privados de cada miembro): { miembro: alineacion }.
async function leerBorradores(db) {
  const s = await db.collection("juegoBorradores").get();
  return Object.fromEntries(s.docs.map(d => [d.id, d.data().alineacion]));
}
// Cada equipo con su once preparado, si lo tiene, en `borrador`.
export const conBorradores = (equipos, borradores = {}) =>
  Object.fromEntries(Object.entries(equipos).map(([m, e]) => [m, borradores[m] ? { ...e, borrador: borradores[m] } : e]));

export async function load(db) {
  // Los equipos se leen una sola vez por pasada (antes se leían también dentro de pasarSaldos): ahorra cuota diaria.
  const equiposS = await db.collection("juegoEquipos").get();
  await pasarSaldos(db, equiposS.docs);
  const saldosS = await db.collection("juegoSaldos").get();
  const saldos = Object.fromEntries(saldosS.docs.map(d => [d.id, +d.data().saldo || 0]));
  const limites = Object.fromEntries(saldosS.docs.map(d => [d.id, +d.data().limite || 0]));
  const [configS, poolS, mercadoS, valoresS, fichajesS, actualS] = await Promise.all([
    db.doc("juego/config").get(), db.doc("pool/actual").get(), db.doc("juego/mercado").get(), db.doc("juego/valores").get(),
    db.collection("juegoFichajes").get(), db.doc("jornada/actual").get()
  ]);
  const calendarioS = await db.doc("jornada/calendario").get();
  const borradores = await leerBorradores(db);
  const ventasS = await db.collection("juegoVentas").get();
  const pool = poolS.exists ? poolS.data().jugadores || [] : [];
  return {
    config: configS.exists ? configS.data() : null,
    pool, poolById: Object.fromEntries(pool.map(p => [p.id, p])),
    fuentePool: poolS.data()?.fuente, fechaPool: poolS.data()?.fecha || 0,
    mercado: mercadoS.exists ? mercadoS.data() : null,
    ajuste: valoresS.exists ? valoresS.data().ajuste || {} : {},
    valores: valoresS.exists ? valoresS.data() : {},
    equipos: conBorradores(Object.fromEntries(equiposS.docs.map(d => [d.id, { ...d.data(), saldo: saldos[d.id] ?? 0, limite: limites[d.id] ?? 0 }])), borradores),
    fichajes: Object.fromEntries(fichajesS.docs.map(d => [d.id, d.data()])),
    actual: actualS.exists ? actualS.data() : null,
    calendario: calendarioS.exists ? calendarioS.data() : null,
    ventas: Object.fromEntries(ventasS.docs.map(d => [d.id, d.data()]))
  };
}

// Avisa en el registro si los datos de la app de cláusulas no tienen la forma que espera el juego
// (ver docs/CONTRATO-DATOS.md). Solo avisa: no cambia nada de lo que hace el árbitro.
export function comprobarContrato(s) {
  const avisos = [];
  const js = Array.isArray(s.pool) ? s.pool : s.pool?.jugadores; // en el estado del árbitro, pool ya es la lista
  if (!Array.isArray(js) || !js.length) avisos.push("pool/actual sin jugadores");
  else {
    const p = js.find(x => x && x.id != null) || {};
    for (const k of ["id", "n", "pos", "v"]) if (!(k in p)) avisos.push(`pool/actual: a los jugadores les falta «${k}»`);
    if (typeof p.id !== "string") avisos.push(`pool/actual: el id de los jugadores no es texto (${typeof p.id})`);
    if ("r" in p && !Array.isArray(p.r)) avisos.push("pool/actual: «r» (racha) no es una lista");
    if ("vp" in p && typeof p.vp !== "number") avisos.push("pool/actual: «vp» (valor anterior) no es un número");
    for (const k of ["f", "esc"]) if (k in p && p[k] !== null && typeof p[k] !== "string") avisos.push(`pool/actual: «${k}» no es texto ni null`);
  }
  if (s.actual && !Array.isArray(s.actual.partidos)) avisos.push("jornada/actual sin partidos");
  for (const a of avisos) console.warn("AVISO datos de la app de cláusulas:", a);
  return avisos;
}

// Inicio de la jornada: su primer partido, adelantados incluidos (ahí se fija el once para toda la jornada).
export const firstMatch = j => primerPartido(j?.partidos || []);
// La jornada actual y las que arrancan antes con partidos adelantados.
export const jornadasEnCurso = s => [s.actual, ...jornadasVivas(s.calendario?.jornadas, s.actual?.numero || 0, now)].filter(j => j?.numero);

export const fmtM = n => `${(n / 1e6).toLocaleString("es-ES", { maximumFractionDigits: 2 })} M`;

export class Caja {
  constructor(db) { this.db = db; this.batch = db.batch(); this.n = 0; }
  async flush() { if (this.n) await this.batch.commit(); this.batch = this.db.batch(); this.n = 0; }
  // Antes de un grupo de operaciones que tienen que ir juntas (k como mucho): si no caben en este lote, se
  // cierra el lote antes, para que nunca queden partidas entre dos.
  async asegurar(k) { if (this.n + k > 400) await this.flush(); }
  async op(fn) { fn(this.batch); if (++this.n >= 400) await this.flush(); }
  mov(member, cantidad, concepto, tipo) {
    return this.op(b => {
      b.set(this.db.collection("juegoMovs").doc(), { member, cantidad: Math.round(cantidad), concepto, tipo, ts: now });
      b.set(this.db.doc("juegoSaldos/" + member), { saldo: FV.increment(Math.round(cantidad)) }, { merge: true });
    });
  }
  // Evento para el muro y, si lleva título, aviso al móvil de los de "para" (todos menos el autor si no se dice).
  evento(e) {
    return this.op(b => b.set(this.db.collection("juegoEventos").doc(), { publico: true, avisado: false, ts: now, ...e }));
  }
}

// ---------- Mercado ----------
// Quien ya no está en la lista (se ha ido de LaLiga) conserva el último valor publicado en la liga.
export const valorDe = (s, id) => (!s.poolById[id] && s.valores?.valor?.[id]) || valorJuego(s.poolById[id]?.v, s.ajuste[id]);
export const plantillaDe = (s, m) => Object.entries(s.fichajes).filter(([, f]) => f.dueno === m).map(([id]) => id);
export const valorPlantilla = (s, m) => plantillaDe(s, m).reduce((a, id) => a + valorDe(s, id), 0);

// El id de una ficha es el de su documento (con el tipo guardado, texto o número): si el campo dice otro jugador, no se le cree.
export const idDeFicha = (f, id) => (f?.id != null && String(f.id) === String(id) ? f.id : id);

// Quita a un jugador del once, el banquillo y el capitán de un miembro. Se escribe solo eso (arrayRemove sobre
// cada lista) y no la alineación entera leída al empezar la pasada, así un cambio que el miembro haga mientras
// el árbitro trabaja no se pisa con una copia vieja.
export async function quitarDeAlineacion(caja, s, m, id) {
  const al = s.equipos[m]?.alineacion;
  if (!al) return;
  s.equipos[m].alineacion = sinJugador(al, id);
  // El id puede estar guardado como número o como texto.
  const ids = [id, ...(Number.isFinite(+id) ? [+id, String(id)] : [])];
  const quitar = FV.arrayRemove(...new Set(ids));
  await caja.op(b => b.update(caja.db.doc("juegoEquipos/" + m), { "alineacion.titulares": quitar, "alineacion.banquillo": quitar, ...(al.capitan === id ? { "alineacion.capitan": null } : {}) }));
}

// ---------- Jornada ----------
// hora: el momento en que se mira (las cesiones caducan).
export function disponibles(s, m, hora = now) {
  return Object.entries(s.fichajes)
    .filter(([, f]) => (f.dueno === m && !f.cesion) || (f.cesion?.a === m && f.cesion.hasta > hora))
    .map(([id]) => id);
}

// Cada liga guarda sus cosas en ligas/{código}/...: se le pasa al árbitro una vista de Firestore
// que antepone ese prefijo a todo lo que empieza por «juego» (lo común —pool, jornadas, avisos— no).
export function vistaLiga(db, codigo) {
  const ruta = p => (p.startsWith("juego") ? `ligas/${codigo}/${p}` : p);
  return { collection: p => db.collection(ruta(p)), doc: p => db.doc(ruta(p)), batch: () => db.batch(), raiz: db };
}
