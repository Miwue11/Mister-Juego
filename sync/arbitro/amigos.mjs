// Móviles de la app de cláusulas (repo Mister): copia los uid vinculados en miembros/* a liga/amigos.uids,
// que es lo que miran las reglas para dejar escribir sus colecciones. No escribe si no ha cambiado.

// Lista ordenada y sin repetidos de los uid vinculados (miembros/{nombre}.uid).
export const uidsVinculados = docs => [...new Set(docs.map(d => d.uid).filter(u => typeof u === "string" && u))].sort();

// ¿Son la misma lista? (las dos ya ordenadas)
const iguales = (a = [], b = []) => a.length === b.length && a.every((x, i) => x === b[i]);

// Escribe liga/amigos si la lista ha cambiado. Devuelve cuántos móviles hay (sin nombres en el registro).
export async function guardarAmigos(db, docs, previa) {
  const uids = uidsVinculados(docs);
  if (!iguales(uids, previa)) await db.doc("liga/amigos").set({ uids, actualizado: Date.now() });
  return uids;
}

// Una vez por pasada: lee miembros/* y liga/amigos y los pone de acuerdo.
export async function copiarAmigos(db) {
  const [miembros, actual] = await Promise.all([db.collection("miembros").get(), db.doc("liga/amigos").get()]);
  return guardarAmigos(db, miembros.docs.map(d => d.data()), actual.data()?.uids);
}

// Durante la guardia: en cuanto alguien vincula o desvincula un móvil, se copia (una lectura por cambio).
export function escucharAmigos(db, fallo) {
  let previa = null;
  return db.collection("miembros").onSnapshot(async q => {
    try { previa = await guardarAmigos(db, q.docs.map(d => d.data()), previa ?? (await db.doc("liga/amigos").get()).data()?.uids); }
    catch (e) { fallo(e); }
  }, fallo);
}
