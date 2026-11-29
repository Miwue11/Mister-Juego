// Ejecuta una acción, avisa con un mensaje y traduce los errores.
import { useCallback } from "react";
import { friendlyError } from "../lib/errors.js";
import { useToast } from "../state/ToastProvider.jsx";

export function useAccion() {
  const toast = useToast();
  return useCallback(async (fn, ok, after) => {
    try {
      const r = await fn();
      if (ok) toast(typeof ok === "function" ? ok(r) : ok);
      after?.(r);
    } catch (e) {
      console.error(e);
      toast(friendlyError(e));
    }
  }, [toast]);
}
