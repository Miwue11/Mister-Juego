// Ejecuta una acción, avisa con un mensaje (con «Deshacer» si se pasa cómo) y traduce los errores.
// Los fallos inesperados (no los de validación) se cuentan para que el admin los vea en el árbitro.
import { useCallback } from "react";
import { UserError, friendlyError } from "../lib/errors.js";
import { contarError } from "../services/errores.js";
import { useJuego } from "../state/JuegoProvider.jsx";
import { useToast } from "../state/ToastProvider.jsx";

// Vibración corta al confirmar algo (si el móvil la tiene).
export const vibrar = (ms = 15) => { try { navigator.vibrate?.(ms); } catch { /* sin vibración */ } };

// Ejecuta una acción con aviso de éxito o error y, si se puede, botón de deshacer. `deshacer` es la función que la
// deshace, o { fn, label, hecho } cuando lo que hace no es volver atrás y hay que llamarlo por su nombre.
export function useAccion() {
  const toast = useToast();
  const liga = useJuego()?.codigo;
  return useCallback(async (fn, ok, after, deshacer) => {
    try {
      const r = await fn();
      vibrar();
      const texto = typeof ok === "function" ? ok(r) : ok;   // sin texto (p. ej. compartir cancelado), sin aviso
      const { fn: volver, label = "Deshacer", hecho = "Deshecho" } = typeof deshacer === "function" ? { fn: deshacer } : deshacer || {};
      if (texto) toast(texto, volver ? {
        label,
        fn: async () => { try { await volver(r); toast(hecho); } catch (e) { toast(friendlyError(e)); } }
      } : null);
      after?.(r);
    } catch (e) {
      console.error(e);
      if (!(e instanceof UserError)) contarError(liga, e);
      vibrar([30, 40, 30]);
      toast(friendlyError(e));
    }
  }, [toast, liga]);
}
