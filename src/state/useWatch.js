// Lectura en tiempo real de documentos y colecciones de Firestore, con reintentos si fallan.
import { useEffect, useState } from "react";
import { watchCollection, watchDoc } from "../services/store.js";
import { marcarFallo, quitarFallo } from "./fallosLectura.js";

// Escucha un documento. Si falla (sin sesión todavía, red caída al volver de otra app…) reintenta
// unas veces en vez de quedarse vacío hasta recargar: antes, un nuevo usuario que entraba desde
// WhatsApp se quedaba sin la lista de jugadores (pool vacío) y no podía rellenar su equipo.
// El valor va unido a la ruta que lo dio: al cambiar de ruta (por ejemplo, al llegar la sesión) no se
// ve nunca el valor de la ruta anterior. Devuelve undefined mientras carga, null si no existe.
export function useWatchDocInfo(path) {
  const [st, setSt] = useState({ p: null, v: undefined, existe: undefined, error: false });
  const [intento, setIntento] = useState(0);
  useEffect(() => setIntento(0), [path]);
  useEffect(() => {
    if (!path) return;
    let t;
    const off = watchDoc(path, v => { quitarFallo(path); setSt({ p: path, v, existe: v !== null, error: false }); }, () => {
      setSt(x => (x.p === path && x.v !== undefined ? { ...x, error: true } : { p: path, v: null, existe: undefined, error: true }));
      if (intento < 6) t = setTimeout(() => setIntento(i => i + 1), 2000 * (intento + 1));
      else marcarFallo(path);   // ya no se reintenta: la app avisa
    });
    return () => { clearTimeout(t); quitarFallo(path); off(); };
  }, [path, intento]);
  if (!path) return { v: null, existe: undefined, error: false };
  return st.p === path ? st : { v: undefined, existe: undefined, error: false };
}
// Solo el valor del documento (undefined mientras carga, null si no existe).
export const useWatchDoc = path => useWatchDocInfo(path).v;
// Una colección en tiempo real, con reintentos si falla (undefined mientras carga).
export function useWatchCol(path, filtro) {
  const [v, setV] = useState(undefined);
  const [intento, setIntento] = useState(0);
  const clave = filtro ? filtro.join("=") : "";
  useEffect(() => setIntento(0), [path, clave]);
  useEffect(() => {
    if (!path) { setV(undefined); return; }
    let t;
    const off = watchCollection(path, v => { quitarFallo(path); setV(v); }, () => {
      setV(x => x ?? []);
      if (intento < 6) t = setTimeout(() => setIntento(i => i + 1), 2000 * (intento + 1));
      else marcarFallo(path);   // ya no se reintenta: la app avisa
    }, { filtro });
    return () => { clearTimeout(t); quitarFallo(path); off(); };
  }, [path, clave, intento]);
  return v;
}

// Estado del juego para toda la app: sesión, liga elegida, sus datos en tiempo real y cálculos derivados.
