// Tirar hacia abajo desde arriba del todo recarga la app. Solo con un gesto claramente vertical
// y largo: no cuenta si empieza dentro de algo que se desliza en horizontal (tira de jornadas,
// chips, gráficas…) ni si el dedo se mueve más de lado que hacia abajo.
import { useEffect, useRef, useState } from "react";
export const UMBRAL = 110;
// ¿El dedo empieza dentro de algo que se desliza en horizontal (tira, chips, gráficas)?
function dentroDeScrollHorizontal(el) {
  for (let n = el; n && n !== document.body; n = n.parentElement) {
    if (n.scrollWidth > n.clientWidth + 2) {
      const ox = getComputedStyle(n).overflowX;
      if (ox === "auto" || ox === "scroll") return true;
    }
  }
  return false;
}
// Capas por encima de la página (pantalla del jugador, hojas, menú, tutorial…): con alguna abierta no se recarga.
const CAPAS = ".pj, .hoja-bg, .cajon-bg, .tuto-bg, .inicio-bg";
// Tirar hacia abajo desde arriba del todo para recargar: devuelve cuánto se ha tirado (para la franja).
export function usePullRefresh() {
  const [tirando, setTirando] = useState(0);
  const g = useRef(null);
  useEffect(() => {
    const start = e => {
      const t = e.touches[0];
      g.current = e.touches.length === 1 && window.scrollY <= 0 && !document.querySelector(CAPAS) && !dentroDeScrollHorizontal(e.target)
        ? { x: t.clientX, y: t.clientY, dir: null } : null;
    };
    const move = e => {
      const s = g.current; if (!s) return;
      const t = e.touches[0], dx = t.clientX - s.x, dy = t.clientY - s.y;
      // Decide la dirección con los primeros 12 px: si es de lado (o hacia arriba), se descarta.
      if (!s.dir) { if (Math.hypot(dx, dy) < 12) return; s.dir = dy > Math.abs(dx) * 1.5 ? "v" : "x"; }
      if (s.dir !== "v" || window.scrollY > 0) { g.current = null; setTirando(0); return; }
      setTirando(Math.max(0, Math.min(140, dy * 0.6)));
    };
    const end = () => { if (g.current?.dir === "v" && tirando >= UMBRAL * 0.6) window.location.reload(); g.current = null; setTirando(0); };
    window.addEventListener("touchstart", start, { passive: true });
    window.addEventListener("touchmove", move, { passive: true });
    window.addEventListener("touchend", end);
    window.addEventListener("touchcancel", end);
    return () => { window.removeEventListener("touchstart", start); window.removeEventListener("touchmove", move); window.removeEventListener("touchend", end); window.removeEventListener("touchcancel", end); };
  }, [tirando]);
  return tirando;
}
