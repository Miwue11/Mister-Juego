// Botón «Copiar código» de la invitación: solo en el navegador, para pegarlo luego en la app instalada.
import { useToast } from "../state/ToastProvider.jsx";

// Verdadero si la web está abierta como app instalada (pantalla de inicio o APK).
export const esAppInstalada = () => window.matchMedia?.("(display-mode: standalone)").matches || window.navigator.standalone === true;

export function BotonCopiarCodigo({ codigo }) {
  const toast = useToast();
  const copiar = async () => {
    try { await navigator.clipboard.writeText(codigo); toast("Código copiado: pégalo en la app"); }
    catch { toast(`Código: ${codigo}`); }
  };
  return <button type="button" className="btn ghost" onClick={copiar}>Copiar código</button>;
}
