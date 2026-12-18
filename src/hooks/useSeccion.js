// Sección activa (y sus parámetros) guardada en el historial del navegador: el botón «atrás» del móvil
// vuelve a la sección anterior en vez de cerrar la app.
import { useEffect, useState } from "react";

// Entrada nueva del historial para una sección; si encima estaba la pantalla de un jugador, la sustituye.
function apuntarSeccion(tab, params) {
  const estado = { tab, params };
  if (window.history.state?.jugador || window.history.state?.hoja) window.history.replaceState(estado, "");
  else window.history.pushState(estado, "");
}

// ¿Es la misma sección con los mismos parámetros que la que ya está apuntada?
const mismaSeccion = (tab, params) => {
  const s = window.history.state;
  return s?.tab === tab && JSON.stringify(s.params || {}) === JSON.stringify(params || {});
};

export function useSeccion(inicial) {
  const [tab, setTab] = useState(inicial);
  const [params, setParams] = useState({});
  // Ir a una sección: se apunta en el historial y se sube arriba del todo.
  const goTo = (t, p = {}) => {
    if (!mismaSeccion(t, p)) apuntarSeccion(t, p);
    setParams(p); setTab(t); window.scrollTo(0, 0);
  };
  // La primera entrada del historial ya es la sección de partida.
  useEffect(() => { if (!window.history.state?.tab) window.history.replaceState({ ...window.history.state, tab: inicial, params: {} }, ""); }, [inicial]);
  // «Atrás» o «adelante»: vuelve a la sección guardada en esa entrada.
  useEffect(() => {
    const f = e => { if (!e.state?.tab) return; setTab(e.state.tab); setParams(e.state.params || {}); };
    window.addEventListener("popstate", f);
    return () => window.removeEventListener("popstate", f);
  }, []);
  return { tab, params, goTo };
}
