// Datos para unirse a una liga desde la portada: el código que trae una invitación (?i=…) y la vista
// previa de la liga de un código (nombre y miembros) mientras se escribe.
import { useEffect, useState } from "react";
import { codigoDeInvitacion, infoLiga, normalizarCodigo } from "../../services/ligas.js";

// Traduce la invitación «ficha» a su código (sin enseñarlo) y limpia la barra de direcciones.
// Llama a alCodigo(código) si es válida o a alFallar() si no.
export function useInvitacion(ficha, alCodigo, alFallar) {
  useEffect(() => {
    if (!ficha) return;
    let vivo = true;
    codigoDeInvitacion(ficha).then(c => {
      if (!vivo) return;
      c ? alCodigo(c) : alFallar();
      window.history.replaceState(window.history.state, "", window.location.pathname);
    }).catch(() => vivo && alFallar());
    return () => { vivo = false; };
  }, []);
}

// Liga de un código de 6 letras: null mientras no está completo, false si no existe, o sus datos.
export function usePreviaLiga(codigo) {
  const [previa, setPrevia] = useState(null);
  useEffect(() => {
    const c = normalizarCodigo(codigo);
    if (c.length !== 6) { setPrevia(null); return; }
    let vivo = true;
    infoLiga(c).then(l => vivo && setPrevia(l || false)).catch(() => vivo && setPrevia(false));
    return () => { vivo = false; };
  }, [codigo]);
  return [previa, setPrevia];
}
