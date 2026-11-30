// Liga actual: todo lo del juego vive en ligas/{código}/... Las rutas que empiezan por «juego»
// se dirigen solas a la liga elegida; lo común (pool, jornadas, fichas, avisos) no cambia.
import { collection as fcol, doc as fdoc } from "firebase/firestore";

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
      window.history.replaceState(null, "", window.location.pathname); // el código no se queda en la barra
      return p;
    }
    return localStorage.getItem(CLAVE);
  } catch { return null; }
})();

export const getLiga = () => codigo;
export function setLiga(c) {
  codigo = c || null;
  try { c ? localStorage.setItem(CLAVE, c) : localStorage.removeItem(CLAVE); } catch { /* sin almacenamiento */ }
}
export const ruta = p => (typeof p === "string" && p.startsWith("juego") && codigo ? `ligas/${codigo}/${p}` : p);

// Igual que doc() y collection() de Firestore, pero dentro de la liga actual.
// doc(collection(...)) sin más argumentos crea una referencia con id automático, como en Firestore.
export const doc = (base, ...partes) => (base?.type === "collection" ? fdoc(base, ...partes) : fdoc(base, ruta(partes.join("/"))));
export const collection = (db, p) => fcol(db, ruta(p));
