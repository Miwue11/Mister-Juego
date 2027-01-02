// Abandonar la liga: el miembro lo pide desde la app (juegoBajas/{nombre}) y aquí se hace todo de una vez.
// Sus jugadores vuelven al mercado como libres, desaparecen su equipo, saldo, pujas, ofertas, ventas y
// cesiones, sale de las jornadas sin cerrar y deja de ser miembro. Si era el admin, pasa a serlo el miembro más antiguo; si era el
// último, la liga se borra entera.
import { FieldValue, FieldPath } from "firebase-admin/firestore";
import { borrarLiga } from "./borrar.mjs";
import { log, now } from "./base.mjs";
import { aliasLiga } from "../lib/registro.mjs";

const DIA = 864e5;

// Borra los documentos de una consulta en lotes.
async function borrarTodos(docs, db) {
  for (let i = 0; i < docs.length; i += 400) {
    const b = db.batch();
    docs.slice(i, i + 400).forEach(d => b.delete(d.ref));
    await b.commit();
  }
}

// 1. Sus jugadores quedan libres: no entran al mercado de golpe, vuelven a la rotación y saldrán
//    al azar en los próximos cierres, como cualquier otro libre. Devuelve sus jugadores y lo que queda a la venta.
async function liberarJugadores(db, s, n) {
  const suyos = Object.entries(s.fichajes).filter(([, f]) => f.dueno === n);
  // Los que le había cedido otro vuelven a su dueño.
  const cedidosAEl = Object.entries(s.fichajes).filter(([, f]) => f.cesion?.a === n && f.dueno !== n);
  const b = db.batch();
  suyos.forEach(([id]) => b.delete(db.doc("juegoFichajes/" + id)));
  cedidosAEl.forEach(([id]) => b.update(db.doc("juegoFichajes/" + id), { cesion: FieldValue.delete() }));
  // Lo que tenía a la venta sale del mercado (sus pujas se ignoran en el cierre).
  const items = (s.mercado?.items || []).filter(i => i.vendedor !== n);
  if (s.mercado) b.update(db.doc("juego/mercado"), { items });
  b.delete(db.doc("juegoEquipos/" + n));
  b.delete(db.doc("juegoSaldos/" + n));
  await b.commit();
  return { suyos, items };
}

// 2. Ofertas que él había aceptado: al que ofreció se le devuelve el dinero reservado. Cada devolución (movimiento,
//    saldo y oferta marcada como «fallida») va en un solo lote: si la baja se repite tras un fallo, no se devuelve dos veces.
async function devolverReservas(db, n, quedan) {
  const acordadas = (await db.collection("juegoOfertas").where("a", "==", n).where("estado", "==", "acordada").get()).docs;
  for (const d of acordadas) {
    const o = d.data();
    const b = db.batch();
    if (o.reservada && quedan.includes(o.de)) {
      b.set(db.collection("juegoMovs").doc(), { member: o.de, cantidad: o.cantidad, concepto: "Devuelto: el vendedor dejó la liga", tipo: "oferta", ts: now });
      b.set(db.doc("juegoSaldos/" + o.de), { saldo: FieldValue.increment(o.cantidad) }, { merge: true });
    }
    b.update(d.ref, { estado: "fallida", motivo: "el vendedor dejó la liga", resuelta: now });
    await b.commit();
  }
}

// Lo que queda a su nombre: pujas, ventas, ofertas y cesiones.
async function borrarRastro(db, raiz, n) {
  const q = (col, campo) => db.collection(col).where(campo, "==", n).get().then(r => r.docs);
  // Movimientos, foto y favoritos también: quien entre después con el mismo nombre no hereda nada de él.
  const suyos = (await Promise.all([db.doc("juegoPerfiles/" + n).get(), db.doc("juegoFavoritos/" + n).get(), db.doc("juegoBorradores/" + n).get()])).filter(d => d.exists);
  await borrarTodos([
    ...suyos, ...await q("juegoMovs", "member"),
    ...await q("juegoPujas", "member"), ...await q("juegoVentas", "vendedor"),
    ...await q("juegoOfertas", "de"), ...await q("juegoOfertas", "a"),
    ...await q("juegoCesiones", "de"), ...await q("juegoCesiones", "a")
  ], raiz);
}

// Fuera de las jornadas sin cerrar: si no, al cerrarlas puntuaría, cobraría premio y ocuparía un puesto sin estar
// ya en la liga (y quien entrara después con su nombre heredaría su once). Las cerradas se quedan como historia.
async function quitarDeJornadas(db, n) {
  const abiertas = (await db.collection("juegoJornadas").where("cerrada", "==", false).get()).docs;
  const campos = ["alineaciones", "fijas", "puntos", "detalle"].flatMap(c => [new FieldPath(c, n), FieldValue.delete()]);
  for (const d of abiertas) await d.ref.update(...campos);
}

// 3. Deja de ser miembro (y de ver la liga en sus móviles). Si era el único admin, pasa a serlo el más antiguo.
async function quitarMiembro(raiz, codigo, liga, n, quedan) {
  const admins = (liga.admins || []).filter(a => a !== n);
  // Si no queda admin, lo hereda el más antiguo. Un «unido» ausente o 0 va al final (no se cuela como el más antiguo).
  if (!admins.length) admins.push([...quedan].sort((a, c) => (liga.miembros[a].unido || Infinity) - (liga.miembros[c].unido || Infinity))[0]);
  const uids = liga.miembros[n].uids || [];
  // Los nombres van como segmentos literales (FieldPath): un nombre con «.» no puede inyectar una ruta de campo
  // y borrar o tocar datos de otro miembro.
  const campos = [new FieldPath("miembros", n), FieldValue.delete(), "admins", admins];
  if (uids.length) campos.push("uids", FieldValue.arrayRemove(...uids));
  if (admins[0] && !liga.miembros[admins[0]]?.admin) campos.push(new FieldPath("miembros", admins[0], "admin"), true);
  await raiz.doc("ligas/" + codigo).update(...campos);
  for (const u of uids) await raiz.doc("usuarios/" + u).set({ ligas: FieldValue.arrayRemove(codigo) }, { merge: true });
}

// 4. Aviso en el tablón.
async function avisarBaja(db, n, quedan, libres) {
  await db.collection("juegoEventos").add({ tipo: "baja", publico: true, avisado: false, ts: now, autor: n,
    titulo: "Baja en la liga", texto: `${n} abandona la liga: sus ${libres} jugadores quedan libres y irán saliendo en el mercado`, para: quedan, tab: "mercado" });
}

// Procesa una baja. Devuelve false si la liga se ha borrado por irse el último miembro.
async function procesarBaja(db, s, raiz, codigo, p) {
  const n = p.id;
  const liga = (await raiz.doc("ligas/" + codigo).get()).data() || {};
  if (!liga.miembros?.[n]) { await p.ref.delete(); return true; }
  const quedan = Object.keys(liga.miembros).filter(x => x !== n);
  if (!quedan.length) { await borrarLiga(raiz, codigo); log(`Borrada la ${aliasLiga(codigo)}: se ha ido el último miembro`); return false; }
  const { suyos, items } = await liberarJugadores(db, s, n);
  await devolverReservas(db, n, quedan);
  await borrarRastro(db, raiz, n);
  await quitarDeJornadas(db, n);
  await quitarMiembro(raiz, codigo, liga, n, quedan);
  await avisarBaja(db, n, quedan, suyos.length);
  await p.ref.delete();
  log(`Baja procesada: ${suyos.length} jugadores libres`);
  suyos.forEach(([id]) => delete s.fichajes[id]);
  if (s.mercado) s.mercado.items = items;
  s.miembros = s.miembros.filter(x => x !== n);
  delete s.equipos?.[n];
  return true;
}

// Procesa todas las bajas pedidas en la liga. db es la vista de la liga (vistaLiga).
export async function bajas(db, s, ligaDoc) {
  const pedidas = (await db.collection("juegoBajas").get()).docs;
  for (const p of pedidas) {
    if (!await procesarBaja(db, s, db.raiz, ligaDoc.id, p)) return;
  }
}
