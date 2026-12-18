// Resumen de los errores que han contado los móviles de una liga (ligas/{c}/juegoErrores) en las últimas
// 24 h: solo código, cuántas veces en total y la versión de la app. Sin nombres ni datos personales.

const DIA = 24 * 3600 * 1000;

// Texto «permission-denied ×3 (v1a2b3c4), unavailable ×1 (…)» o null si no hay nada reciente.
export function textoErrores(docs, ahora = Date.now()) {
  const recientes = docs
    .map(d => ({ codigo: d.id, ...d.data() }))
    .filter(e => (e.ts?.toMillis?.() ?? e.ts ?? 0) > ahora - DIA)
    .sort((a, b) => (b.n || 0) - (a.n || 0));
  return recientes.length ? recientes.map(e => `${e.codigo} ×${e.n || 0} (v${e.v || "?"})`).join(", ") : null;
}

// Lee los contadores de la liga y devuelve el texto para el registro.
export async function resumenErrores(db, codigo) {
  const snap = await db.collection(`ligas/${codigo}/juegoErrores`).get();
  return textoErrores(snap.docs);
}
