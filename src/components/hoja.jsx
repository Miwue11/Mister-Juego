// Hojas (ventanas que suben desde abajo en móvil y centradas en pantallas grandes) y confirmaciones.
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useSobreFicha } from "../state/pantallaJugador.js";
import { useAtrasCierra } from "../hooks/useAtrasCierra.js";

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

// Arrastrar la hoja hacia abajo desde su asa o su título: si baja más de 90 px se cierra.
function useArrastrar(onClose) {
  const [dy, setDy] = useState(0);
  const inicio = useRef(null);
  const handlers = {
    onPointerDown: e => { if (e.target.closest("button")) return; inicio.current = e.clientY; e.currentTarget.setPointerCapture?.(e.pointerId); },
    onPointerMove: e => { if (inicio.current != null) setDy(Math.max(0, e.clientY - inicio.current)); },
    onPointerUp: () => { if (inicio.current == null) return; inicio.current = null; if (dy > 90) onClose(); else setDy(0); },
    onPointerCancel: () => { inicio.current = null; setDy(0); }
  };
  return [dy, handlers];
}

// Hoja con asa, título y botón de cerrar; se cierra con Escape, tocando fuera, deslizándola hacia abajo
// o con «atrás» del móvil.
// Se pinta en <body>: así no hereda el color ni la capa de donde se abre (la ayuda sale de la cabecera).
export function Hoja({ onClose, children, title, alta }) {
  const sobreFicha = useSobreFicha();
  const [dy, arrastre] = useArrastrar(onClose);
  useEffect(() => {
    const k = e => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  useEffect(() => { bloquearFondo(); return soltarFondo; }, []);
  useAtrasCierra(onClose);
  return createPortal(
    <div className={`hoja-bg ${sobreFicha ? "sobre-ficha" : ""}`} onClick={onClose}>
      <div className={`hoja ${alta ? "alta" : ""}`} role="dialog" aria-modal="true" aria-label={typeof title === "string" ? title : undefined} onClick={e => e.stopPropagation()}
        style={dy ? { transform: `translateY(${dy}px)`, transition: "none" } : undefined}>
        <div className="hoja-cab" {...arrastre}>
          <span className="hoja-asa" aria-hidden="true" />
          <h2>{title}</h2>
          <button className="hoja-x" onClick={onClose} aria-label="Cerrar">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </div>
        {children}
      </div>
    </div>,
    document.body
  );
}
