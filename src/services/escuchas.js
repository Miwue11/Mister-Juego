// Escuchas compartidas: si dos pantallas piden lo mismo (o se vuelve a una sección al poco de salir),
// se usa una sola escucha de Firestore. Al quedarse sin nadie, sigue viva un rato antes de cerrarse,
// así cambiar de sección y volver no vuelve a leer todos los documentos.

const ESPERA_CIERRE = 3 * 60 * 1000;   // ms que sigue abierta sin nadie mirando
const abiertas = new Map();            // clave → { off, subs: Set<{onData, onError}>, ultimo, tiene, cierre }

// Avisa a todos los que miran esa escucha del dato nuevo.
function repartir(e, v) {
  e.ultimo = v; e.tiene = true;
  for (const s of e.subs) s.onData(v);
}

// Error (permisos, red): se avisa a todos y la escucha se olvida para que el siguiente intento abra otra.
function fallar(clave, e, err) {
  abiertas.delete(clave);
  clearTimeout(e.cierre);
  for (const s of e.subs) s.onError?.(err);
}

// Abre la escucha de una clave con la función abrir(onData, onError) → off.
function crear(clave, abrir) {
  const e = { subs: new Set(), ultimo: undefined, tiene: false, cierre: null };
  abiertas.set(clave, e);
  e.off = abrir(v => repartir(e, v), err => fallar(clave, e, err));
  return e;
}

// Deja de mirar: si era el último, la escucha se cierra pasado ESPERA_CIERRE (salvo que alguien vuelva).
function soltar(clave, e, sub) {
  e.subs.delete(sub);
  if (e.subs.size || abiertas.get(clave) !== e) return;
  e.cierre = setTimeout(() => { if (!e.subs.size) { abiertas.delete(clave); e.off?.(); } }, ESPERA_CIERRE);
}

// Mira una escucha compartida; devuelve la función para dejar de mirarla.
export function compartida(clave, abrir, onData, onError) {
  const e = abiertas.get(clave) || crear(clave, abrir);
  clearTimeout(e.cierre);
  const sub = { onData, onError };
  e.subs.add(sub);
  if (e.tiene) onData(e.ultimo);
  return () => soltar(clave, e, sub);
}
