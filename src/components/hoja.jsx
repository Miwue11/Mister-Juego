// Hojas (ventanas que suben desde abajo en móvil y centradas en pantallas grandes) y confirmaciones.
import { useEffect } from "react";

// Mientras haya una hoja abierta, la página de detrás no se mueve (también en iPhone).
let hojasAbiertas = 0, scrollGuardado = 0;
// Fija la página de detrás al abrir una hoja (lleva la cuenta si hay varias).
export function bloquearFondo() {
  if (hojasAbiertas++ > 0) return;
  scrollGuardado = window.scrollY;
  Object.assign(document.body.style, { position: "fixed", top: `-${scrollGuardado}px`, left: "0", right: "0", overflow: "hidden" });
}

// Devuelve la página de detrás a donde estaba al cerrar la última hoja.
export function soltarFondo() {
  if (--hojasAbiertas > 0) return;
  Object.assign(document.body.style, { position: "", top: "", left: "", right: "", overflow: "" });
  window.scrollTo(0, scrollGuardado);
}

// Hoja con título y botón de cerrar; se cierra también con Escape o tocando fuera.
export function Hoja({ onClose, children, title }) {
  useEffect(() => {
    const k = e => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  useEffect(() => { bloquearFondo(); return soltarFondo; }, []);
  return (
    <div className="hoja-bg" onClick={onClose}>
      <div className="hoja" role="dialog" aria-modal="true" onClick={e => e.stopPropagation()}>
        <div className="row"><h2>{title}</h2><button className="btn ghost sm" onClick={onClose}>Cerrar</button></div>
        {children}
      </div>
    </div>
  );
}

// Confirmación con resumen de dinero antes de una acción con dinero (prevención de errores).
export function Confirmar({ lineas, okLabel, onOk, onCancel, peligro }) {
  return (
    <div className="confirmar" role="alertdialog" aria-label={okLabel}>
      {lineas.map(([k, v, cls]) => <div key={k} className="row"><span className="k">{k}</span><b className={cls || ""}>{v}</b></div>)}
      <div className="btns">
        <button className={`btn ${peligro ? "bad-solid" : "ok"} cta`} onClick={onOk}>{okLabel}</button>
        <button className="btn ghost" onClick={onCancel}>Cancelar</button>
      </div>
    </div>
  );
}
