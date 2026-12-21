// Carga diferida de una sección (React.lazy). Si su archivo ya no existe porque se ha publicado una
// versión nueva mientras la app estaba abierta, recarga la página una vez para traer la nueva.
import { lazy } from "react";

const CLAVE = "liguillaRecargaSeccion";

// Recarga como mucho una vez por minuto (si vuelve a fallar, se ve el error en vez de un bucle).
function recargarUnaVez(err) {
  let antes = 0;
  try { antes = +sessionStorage.getItem(CLAVE) || 0; sessionStorage.setItem(CLAVE, String(Date.now())); } catch { /* sin almacenamiento */ }
  if (Date.now() - antes > 60000) window.location.reload();
  throw err;
}

// cargar: () => import("…"); nombre: el export de la sección.
export const cargarSeccion = (cargar, nombre) => lazy(() => cargar().then(m => ({ default: m[nombre] }), recargarUnaVez));
