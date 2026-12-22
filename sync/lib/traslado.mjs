// Cambiar el código de una liga: el código es el id del documento, así que se copia la liga entera a un código nuevo
// y se borra la vieja. Durante la copia la liga queda congelada (sin móviles: las reglas no dejan escribir ni leer).
// El cambio en sí es una sola escritura: liga nueva, ligas de cada móvil y borrado de la vieja, todo o nada.
import { isDeepStrictEqual } from "node:util";
import { FieldValue } from "firebase-admin/firestore";
import { nuevoCodigo } from "../../shared/reglas.js";

const LOTE = 200;
const SIN_COPIAR = new Set(["intentos"]);   // pruebas de PIN de los últimos segundos: no hacen falta

// Escribe por lotes: poner(lote, elemento) para cada elemento.
async function porLotes(db, lista, poner) {
  for (let i = 0; i < lista.length; i += LOTE) {
    const b = db.batch();
    lista.slice(i, i + LOTE).forEach(x => poner(b, x));
    await b.commit();
  }
}

// Todos los documentos que cuelgan de la liga: { "colección/id": datos }. La liga solo tiene un nivel de colecciones.
export async function leerLiga(ref) {
  const out = {};
  for (const c of await ref.listCollections()) {
    if (SIN_COPIAR.has(c.id)) continue;
    for (const d of (await c.get()).docs) out[`${c.id}/${d.id}`] = d.data();
  }
  return out;
}

// Liga sin móviles; los guarda en «traslado» para poder devolverlos si algo falla.
export function congelada(liga, ahora = Date.now()) {
  const miembros = Object.fromEntries(Object.entries(liga.miembros || {}).map(([n, m]) => [n, { ...m, uids: [] }]));
  const uidsDe = Object.fromEntries(Object.entries(liga.miembros || {}).map(([n, m]) => [n, m.uids || []]));
  return { ...liga, uids: [], miembros, traslado: { uids: liga.uids || [], miembros: uidsDe, ts: ahora } };
}

// Lo contrario de congelada (si no lo estaba, la devuelve igual).
export function descongelada(liga) {
  if (!liga.traslado) return liga;
  const { traslado, ...resto } = liga;
  const miembros = Object.fromEntries(Object.entries(liga.miembros || {}).map(([n, m]) => [n, { ...m, uids: traslado.miembros?.[n] || m.uids || [] }]));
  return { ...resto, uids: traslado.uids || [], miembros };
}

// La liga con su código nuevo. salPin: el código con el que se hicieron las huellas de los PIN (así siguen valiendo).
// Sin invitación: la vieja se podía leer con el código viejo; la app crea otra cuando haga falta.
export function conCodigo(liga, viejo, nuevo) {
  const { invitacion, ...resto } = descongelada(liga);
  return { ...resto, codigo: nuevo, salPin: liga.salPin || viejo };
}

// Lo que cambia en usuarios/{uid} de un móvil de la liga: sus ligas, las silenciadas y a dónde se ha ido la vieja.
export function usuarioTrasladado(u, viejo, nuevo) {
  const cambia = l => [...new Set((l || []).map(c => (c === viejo ? nuevo : c)))];
  const out = { ligas: [...new Set([...cambia(u?.ligas), nuevo])], traslados: { ...(u?.traslados || {}), [viejo]: nuevo } };
  if (u?.ligasSinAvisos) out.ligasSinAvisos = cambia(u.ligasSinAvisos);
  return out;
}

// Un código que no exista todavía.
async function codigoLibre(db) {
  for (let i = 0; i < 20; i++) {
    const c = nuevoCodigo();
    if (!(await db.doc("ligas/" + c).get()).exists) return c;
  }
  throw new Error("no sale un código libre");
}

// Copia todo lo que cuelga de la liga y comprueba, leyéndolo otra vez, que ha quedado idéntico.
async function copiar(db, de, a) {
  const docs = await leerLiga(de);
  await porLotes(db, Object.entries(docs), (b, [ruta, datos]) => b.set(a.collection(ruta.split("/")[0]).doc(ruta.slice(ruta.indexOf("/") + 1)), datos));
  if (!isDeepStrictEqual(await leerLiga(a), docs)) throw new Error("la copia no es idéntica");
  return Object.keys(docs).length;
}

// La escritura del cambio. Quien solo tenga el código apuntado sin ser miembro (pudo verlo) lo pierde y no recibe el nuevo.
async function cambiar(db, liga, viejaRef, nuevaRef, leida) {
  const viejo = viejaRef.id, nuevo = nuevaRef.id;
  const dentro = new Set(liga.uids || []);
  const apuntados = (await db.collection("usuarios").where("ligas", "array-contains", viejo).get()).docs.map(d => d.id);
  const invitaciones = (await db.collection("invitaciones").where("codigo", "==", viejo).get()).docs;
  const b = db.batch();
  b.create(nuevaRef, conCodigo(liga, viejo, nuevo));
  for (const uid of dentro) {
    const ref = db.doc("usuarios/" + uid);
    b.set(ref, usuarioTrasladado((await ref.get()).data(), viejo, nuevo), { merge: true });
  }
  for (const uid of apuntados) if (!dentro.has(uid)) b.update(db.doc("usuarios/" + uid), { ligas: FieldValue.arrayRemove(viejo) });
  for (const d of invitaciones) b.delete(d.ref);
  b.delete(viejaRef, { lastUpdateTime: leida });   // si alguien ha tocado la liga entre medias, no se cambia nada
  await b.commit();
}

// Cambia el código de una liga. Si falla antes del cambio, la deja como estaba y borra la copia a medias.
// Devuelve { nuevo, documentos, moviles } o lanza el error.
export async function trasladarLiga(db, viejo, { alCopiar } = {}) {
  const viejaRef = db.doc("ligas/" + viejo);
  const snap = await viejaRef.get();
  if (!snap.exists) throw new Error("no existe la liga");
  const liga = descongelada(snap.data());   // una pasada anterior cortada la pudo dejar congelada
  const nuevaRef = db.doc("ligas/" + (await codigoLibre(db)));
  let documentos;
  try {
    const { writeTime } = await viejaRef.set(congelada(liga));
    documentos = await copiar(db, viejaRef, nuevaRef);
    await alCopiar?.(viejaRef);
    await cambiar(db, liga, viejaRef, nuevaRef, writeTime);
  } catch (e) {
    const actual = await viejaRef.get();
    if (actual.exists) {
      await viejaRef.set(descongelada(actual.data()));
      await db.recursiveDelete(nuevaRef);
    }
    throw e;
  }
  await db.recursiveDelete(viejaRef);
  return { nuevo: nuevaRef.id, documentos, moviles: (liga.uids || []).length };
}
