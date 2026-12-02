// Avisos breves. Pueden llevar una acción (p. ej. «Deshacer»), y entonces duran 5 s.
import { createContext, useCallback, useContext, useRef, useState } from "react";

const ToastContext = createContext(() => {});
const TOAST_MS = 3800;
const UNDO_MS = 5000;

// Avisos breves abajo (con botón de deshacer si lo hay).
export function ToastProvider({ children }) {
  const [t, setT] = useState(null);
  const timer = useRef(null);
  const toast = useCallback((text, accion) => {
    setT({ text, accion, id: Date.now() });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setT(null), accion ? UNDO_MS : TOAST_MS);
  }, []);
  return (
    <ToastContext.Provider value={toast}>
      {children}
      {t && (
        <div className="toast" role="status" key={t.id}>
          <span>{t.text}</span>
          {t.accion && <button type="button" className="toast-btn" onClick={() => { setT(null); t.accion.fn(); }}>{t.accion.label}</button>}
          {t.accion && <i className="toast-bar" style={{ animationDuration: `${UNDO_MS}ms` }} />}
        </div>
      )}
    </ToastContext.Provider>
  );
}

// Para mostrar un aviso breve desde cualquier componente.
export const useToast = () => useContext(ToastContext);
