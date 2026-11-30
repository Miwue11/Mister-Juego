// Suscripciones genéricas a Firestore.
import { collection, doc, limit, onSnapshot, orderBy, query, where } from "firebase/firestore";
import { db } from "../config/firebase.js";
import { ruta } from "../lib/liga.js";

const rows = snap => snap.docs.map(d => ({ id: d.id, ...d.data() }));

// filtro: [campo, valor] para traer solo lo tuyo (las reglas no dejan leer lo de los demás).
export function watchCollection(path, onData, onError, { order, max, filtro } = {}) {
  let ref = collection(db, ruta(path));
  if (filtro) ref = query(ref, where(filtro[0], "==", filtro[1]));
  if (order) ref = query(ref, orderBy(order.field, order.dir || "asc"), ...(max ? [limit(max)] : []));
  return onSnapshot(ref, snap => onData(rows(snap)), onError);
}

export function watchDoc(path, onData, onError) {
  return onSnapshot(doc(db, ruta(path)), snap => onData(snap.exists() ? snap.data() : null), onError);
}
