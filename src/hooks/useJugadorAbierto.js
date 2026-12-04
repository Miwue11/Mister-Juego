// Pantalla de un jugador abierta (id) y, si se pide, con una acción ya abierta (p. ej. "pujar").
// Se apila en el historial del navegador para que «atrás» del móvil la cierre.
import { useEffect, useState } from "react";

export function useJugadorAbierto() {
  const [jugador, setJugador] = useState(null);
  const [accion, setAccion] = useState(null);
  const abrir = (id, acc = null) => { if (id == null) return; window.history.pushState({ jugador: String(id) }, ""); setAccion(acc); setJugador(String(id)); };
  const cerrar = () => (window.history.state?.jugador ? window.history.back() : setJugador(null));
  useEffect(() => {
    const f = e => setJugador(e.state?.jugador || null);
    window.addEventListener("popstate", f);
    return () => window.removeEventListener("popstate", f);
  }, []);
  return { jugador, accion, abrir, cerrar };
}
