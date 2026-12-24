// Botón «Pegar»: lee el portapapeles y deja el código de liga que haya (también si es el mensaje entero de la invitación).
import { codigoDeTexto } from "../lib/codigoInvitacion.js";
import { useToast } from "../state/ToastProvider.jsx";

export function BotonPegarCodigo({ alCodigo }) {
  const toast = useToast();
  const pegar = async () => {
    try {
      const c = codigoDeTexto(await navigator.clipboard.readText());
      c ? alCodigo(c) : toast("No hay ningún código copiado");
    } catch { toast("No se pudo leer lo copiado. Escribe el código a mano"); }
  };
  return <button type="button" className="btn ghost sm" onClick={pegar}>Pegar</button>;
}
