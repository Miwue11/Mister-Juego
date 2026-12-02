// Botones para invitar a la liga. WhatsApp va con un enlace wa.me directo (lo más fiable en Android:
// el menú de compartir del sistema a veces pierde el enlace o el texto). El mensaje lleva el enlace
// y también el código, por si alguien prefiere escribirlo a mano.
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
  const texto = `Únete a mi liga «${j.liga?.nombre || "La Liguilla"}» en La Liguilla:\n${url}\n\nCódigo: ${j.codigo}`;
  const listo = enlace !== null;
  const compartir = async () => {
    try { await navigator.share({ text: texto }); }
    catch (e) { if (e?.name !== "AbortError") copiar(); }
  };
  const copiar = async () => {
    try { await navigator.clipboard.writeText(texto); toast("Invitación copiada: pégala donde quieras"); }
    catch { toast(`Código: ${j.codigo}`); }
  };
  return (
    <div className={className}>
      <a className={`btn ok ${listo ? "" : "off"}`} href={listo ? `https://wa.me/?text=${encodeURIComponent(texto)}` : undefined}
        target="_blank" rel="noopener noreferrer" aria-disabled={!listo}>WhatsApp</a>
      {typeof navigator !== "undefined" && navigator.share && <button className="btn" disabled={!listo} onClick={compartir}>Compartir</button>}
      <button className="btn ghost" disabled={!listo} onClick={copiar}>Copiar</button>
    </div>
  );
}
