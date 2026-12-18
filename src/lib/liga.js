// Liga abierta en este móvil (se recuerda entre visitas). Solo guarda qué liga elegiste: las rutas de
// Firestore se escriben completas (ligas/{código}/…) donde se usan, nunca se completan solas.

const CLAVE = "ligaActual";
// Un aviso abre la app con ?liga=CÓDIGO para ir directo a esa liga.
let codigo = (() => {
  try {
    const q = new URLSearchParams(window.location.search);
    // Con un enlace de invitación se abre la portada para unirse, aunque ya tengas otra liga.
    if (q.get("i") || q.get("unirse")) return null;
    const p = q.get("liga");
    if (p && /^[A-Z0-9]{6}$/.test(p)) {
      localStorage.setItem(CLAVE, p);
      // El código no se queda en la barra; el resto (por ejemplo ?tab=) sí, que lo usa la app al arrancar.
      q.delete("liga");
      window.history.replaceState(window.history.state, "", window.location.pathname + (q.toString() ? "?" + q : ""));
      return p;
    }
    return localStorage.getItem(CLAVE);
  } catch { return null; }
})();

// Código de la liga abierta en este móvil.
export const getLiga = () => codigo;
// Cambia la liga abierta y la recuerda.
export function setLiga(c) {
  codigo = c || null;
  try { c ? localStorage.setItem(CLAVE, c) : localStorage.removeItem(CLAVE); } catch { /* sin almacenamiento */ }
}
