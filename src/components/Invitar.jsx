// Botones para invitar a la liga. Lo principal es el código (copiarlo y pegarlo en la app: en iPhone un enlace no abre la
// app instalada). WhatsApp va con un enlace wa.me directo (lo más fiable en Android) y el mensaje lleva primero el código
// y, aparte, el enlace para quien aún no tiene la app.
import { useEffect, useState } from "react";
import { enlaceInvitacion } from "../services/ligas.js";
import { useToast } from "../state/ToastProvider.jsx";

// Botones WhatsApp, Compartir y Copiar con la invitación (enlace y código).
export function Invitar({ j, className = "btns" }) {
  const toast = useToast();
  const [enlace, setEnlace] = useState(null);
  useEffect(() => {
    let vivo = true;
    if (j.codigo) enlaceInvitacion(j.codigo, j.liga).then(e => vivo && setEnlace(e)).catch(() => vivo && setEnlace(""));
    return () => { vivo = false; };
  }, [j.codigo, j.liga?.invitacion]);
  // Sin enlace (fallo al prepararlo) se invita igual con el código y la dirección de la app.
  const url = enlace || `${window.location.origin}${window.location.pathname}?unirse=${j.codigo}`;
  const texto = `Únete a mi liga «${j.liga?.nombre || "La Liguilla"}» en La Liguilla.\n\nCódigo: ${j.codigo}\n(cópialo y pégalo en «Unirse» dentro de la app)\n\nSi aún no la tienes, entra aquí: ${url}`;
  const listo = enlace !== null;
  const compartir = async () => {
    try { await navigator.share({ text: texto }); }
    catch (e) { if (e?.name !== "AbortError") copiar(); }
  };
  const copiar = async () => {
    try { await navigator.clipboard.writeText(j.codigo); toast("Código copiado: pégalo en «Unirse»"); }
    catch { toast(`Código: ${j.codigo}`); }
  };
  return (
    <div className={className}>
      <a className={`btn ok ${listo ? "" : "off"}`} href={listo ? `https://wa.me/?text=${encodeURIComponent(texto)}` : undefined}
        target="_blank" rel="noopener noreferrer" aria-disabled={!listo}>WhatsApp</a>
      {typeof navigator !== "undefined" && navigator.share && <button className="btn" disabled={!listo} onClick={compartir}>Compartir</button>}
      <button className="btn ghost" disabled={!listo} onClick={copiar}>Copiar código</button>
    </div>
  );
}
