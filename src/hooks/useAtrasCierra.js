// Una ventana abierta (hoja) ocupa una entrada del historial: «atrás» del móvil la cierra en vez de
// cambiar de sección o salir de la app. Si se cierra con la X, se quita esa entrada.
import { useEffect, useRef } from "react";

let siguiente = 0, porRetirar = 0;

// Quita del historial las entradas de las hojas cerradas a mano; si se cierran varias a la vez, de una sola vez.
function retirarEntrada() {
  if (porRetirar++ > 0) return;
  queueMicrotask(() => { const n = porRetirar; porRetirar = 0; window.history.go(-n); });
}

export function useAtrasCierra(onClose) {
  const cerrar = useRef(onClose);
  cerrar.current = onClose;
  useEffect(() => {
    const id = ++siguiente;
    window.history.pushState({ ...window.history.state, hoja: id }, "");
    // Al volver atrás, la entrada de esta hoja ya no es la actual: se cierra.
    const f = e => { if ((e.state?.hoja || 0) < id) cerrar.current(); };
    window.addEventListener("popstate", f);
    return () => {
      window.removeEventListener("popstate", f);
      // Cerrada por la X, tocando fuera o con Escape: su entrada (o una de encima) sigue en el historial.
      if ((window.history.state?.hoja || 0) >= id) retirarEntrada();
    };
  }, []);
}
