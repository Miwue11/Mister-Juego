// Ejecuta una acción, avisa con un mensaje (con «Deshacer» si se pasa cómo) y traduce los errores.
import { useCallback } from "react";
import { friendlyError } from "../lib/errors.js";
import { useToast } from "../state/ToastProvider.jsx";

// Vibración corta al confirmar algo (si el móvil la tiene).
export const vibrar = (ms = 15) => { try { navigator.vibrate?.(ms); } catch { /* sin vibración */ } };

// Ejecuta una acción con aviso de éxito o error y, si se puede, botón de deshacer.
export function useAccion() {
  const toast = useToast();
  return useCallback(async (fn, ok, after, deshacer) => {
    try {
      const r = await fn();
      vibrar();
      if (ok) toast(typeof ok === "function" ? ok(r) : ok, deshacer ? {
        label: "Deshacer",
        fn: async () => { try { await deshacer(r); toast("Deshecho"); } catch (e) { toast(friendlyError(e)); } }
      } : null);
      after?.(r);
    } catch (e) {
      console.error(e);
      vibrar([30, 40, 30]);
      toast(friendlyError(e));
    }
  }, [toast]);
}
