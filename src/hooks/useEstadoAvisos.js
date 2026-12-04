// Estado de los avisos al móvil en este aparato ("granted", "default", "denied", "ios-install"…) y cómo refrescarlo.
import { useEffect, useState } from "react";
import { pushStatus } from "../services/push.js";

// [estado, refrescar]: null mientras se consulta.
export function useEstadoAvisos() {
  const [estado, setEstado] = useState(null);
  const refrescar = () => pushStatus().then(setEstado);
  useEffect(() => { refrescar(); }, []);
  return [estado, refrescar];
}
