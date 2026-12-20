// Lecturas de Firestore que siguen fallando tras los reintentos (sin red, sin permiso, cuota agotada…).
// Así la app avisa en vez de enseñar datos vacíos como si fueran verdad.
import { useSyncExternalStore } from "react";

const rutas = new Set();
const oyentes = new Set();
let hay = false;

// Avisa a quien mira solo si cambia el «hay algún fallo» (no por cada ruta).
function avisar() {
  const ahora = rutas.size > 0;
  if (ahora === hay) return;
  hay = ahora;
  oyentes.forEach(f => f());
}

export function marcarFallo(ruta) { rutas.add(ruta); avisar(); }
export function quitarFallo(ruta) { if (rutas.delete(ruta)) avisar(); }

const suscribir = f => { oyentes.add(f); return () => oyentes.delete(f); };
// true si alguna lectura sigue sin poder hacerse.
export const useHayFallos = () => useSyncExternalStore(suscribir, () => hay);
