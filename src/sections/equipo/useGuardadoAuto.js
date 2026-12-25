// Guardado automático de la alineación: la escribe en cuanto cambia y cuenta cómo ha ido
// (null sin cambios, "guardando", "guardado" o "error"). No toca el comodín.
import { useRef, useState } from "react";
import { useAccion } from "../../hooks/useAccion.js";

export function useGuardadoAuto(j, bloqueada) {
  const run = useAccion();
  const [estado, setEstado] = useState(null);
  const ultimo = useRef(0);   // solo el último guardado pone el estado

  // Guarda la alineación y devuelve si se ha podido.
  async function guardar(al, plantilla) {
    const n = ++ultimo.current;
    let ok = false;
    setEstado("guardando");
    await run(() => j.acc.guardarAlineacion(j.me, al, plantilla, bloqueada, j.oncePrivado), null, () => { ok = true; });
    if (n === ultimo.current) setEstado(ok ? "guardado" : "error");
    return ok;
  }
  return { estado, guardar };
}
