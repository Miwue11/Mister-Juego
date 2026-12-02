// Suscripciones genéricas a Firestore. Las rutas van completas (ligas/{código}/… para lo de una liga).
import { collection, doc, limit, onSnapshot, orderBy, query, where } from "firebase/firestore";
import { db } from "../config/firebase.js";

const rows = snap => snap.docs.map(d => ({ id: d.id, ...d.data() }));

// filtro: [campo, valor] para traer solo lo tuyo (las reglas no dejan leer lo de los demás).
export function watchCollection(path, onData, onError, { order, max, filtro } = {}) {
  let ref = collection(db, path);
  // filtro: [campo, valor] o [campo, [valores]] (cualquiera de ellos).
  if (filtro) ref = query(ref, where(filtro[0], Array.isArray(filtro[1]) ? "in" : "==", filtro[1]));
  if (order) ref = query(ref, orderBy(order.field, order.dir || "asc"), ...(max ? [limit(max)] : []));
  return onSnapshot(ref, snap => onData(rows(snap)), onError);
}

// Escucha un documento: onData(datos o null si no existe), onError si falla.
export function watchDoc(path, onData, onError) {
  return onSnapshot(doc(db, path), snap => onData(snap.exists() ? snap.data() : null), onError);
}
