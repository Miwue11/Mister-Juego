// Suscripción a un documento mientras el componente está montado (null = sin ruta).
import { useEffect, useState } from "react";
import { watchDoc } from "../services/store.js";

// Un documento de Firestore en tiempo real (undefined mientras carga).
export function useDoc(path) {
  const [state, setState] = useState({ path: null, data: null, loading: !!path });
  useEffect(() => {
    if (!path) { setState({ path: null, data: null, loading: false }); return; }
    setState({ path, data: null, loading: true });
    return watchDoc(path, data => setState({ path, data, loading: false }), () => setState({ path, data: null, loading: false }));
  }, [path]);
  return state.path === path ? state : { path, data: null, loading: !!path };
}
