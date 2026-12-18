// Pantalla de un jugador abierta (id) y, si se pide, con una acción ya abierta (p. ej. "pujar").
// Se apila en el historial del navegador para que «atrás» del móvil la cierre.
import { useEffect, useState } from "react";

// Entrada del historial con el jugador encima de la sección; si se abre desde una hoja, ocupa su sitio.
function apuntarJugador(id) {
  const { tab, params } = window.history.state || {};
  const estado = { tab, params, jugador: id };
  if (window.history.state?.hoja) window.history.replaceState(estado, "");
  else window.history.pushState(estado, "");
}

export function useJugadorAbierto() {
  const [jugador, setJugador] = useState(null);
  const [accion, setAccion] = useState(null);
  const abrir = (id, acc = null) => { if (id == null) return; apuntarJugador(String(id)); setAccion(acc); setJugador(String(id)); };
  const cerrar = () => (window.history.state?.jugador ? window.history.back() : setJugador(null));
  // Quitarla sin tocar el historial: la sección a la que se va ocupa su entrada.
  const soltar = () => setJugador(null);
  useEffect(() => {
    const f = e => setJugador(e.state?.jugador || null);
    window.addEventListener("popstate", f);
    return () => window.removeEventListener("popstate", f);
  }, []);
  return { jugador, accion, abrir, cerrar, soltar };
}
