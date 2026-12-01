// Actualización automática: al volver a la app (y cada 15 min) mira si hay una versión publicada nueva
// y, si la hay, recarga. No recarga mientras escribes en un campo, para no perder lo escrito.
/* global __VERSION__ */
// @ts-ignore: lo pone Vite al compilar (vite.config.js)
const ACTUAL = typeof __VERSION__ === "string" ? __VERSION__ : "dev";
let mirando = false;

async function comprobar() {
  if (mirando || ACTUAL === "dev" || document.visibilityState !== "visible") return;
  mirando = true;
  try {
    const r = await fetch(`version.json?t=${Date.now()}`, { cache: "no-store" });
    const { v } = await r.json();
    const escribiendo = ["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName);
    if (v && v !== ACTUAL && !escribiendo) window.location.reload();
  } catch { /* sin red: ya se mirará */ } finally { mirando = false; }
}

export function vigilarActualizaciones() {
  document.addEventListener("visibilitychange", comprobar);
  window.addEventListener("focus", comprobar);
  setInterval(comprobar, 15 * 60 * 1000);
  comprobar();
}
