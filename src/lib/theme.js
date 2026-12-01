// Tema de la app: "light", "dark" o "auto" (sigue al móvil). Se guarda en este dispositivo.
const KEY = "tema";
const media = () => window.matchMedia?.("(prefers-color-scheme: dark)");

export function getThemePref() {
  try { return localStorage.getItem(KEY) || "auto"; } catch { return "auto"; }
}

// Paleta de colores en prueba: se activa en este móvil abriendo la app con ?paleta=oliva
// (y se quita con ?paleta=normal). Los demás siguen viendo la de siempre.
const PALETAS = ["oliva"];
const KEY_PAL = "paleta";
export function getPaleta() {
  try {
    const q = new URLSearchParams(window.location.search).get("paleta");
    if (q) {
      if (PALETAS.includes(q)) localStorage.setItem(KEY_PAL, q); else localStorage.removeItem(KEY_PAL);
      const u = new URL(window.location.href); u.searchParams.delete("paleta");
      window.history.replaceState(null, "", u.pathname + u.search + u.hash);
    }
    const p = localStorage.getItem(KEY_PAL);
    return PALETAS.includes(p) ? p : null;
  } catch { return null; }
}
const COLOR_BARRA = { oliva: { dark: "#0b0d0a", light: "#1a1d17" } };

export function applyTheme(pref = getThemePref()) {
  const dark = pref === "dark" || (pref === "auto" && !!media()?.matches);
  const paleta = getPaleta();
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  if (paleta) document.documentElement.dataset.paleta = paleta; else delete document.documentElement.dataset.paleta;
  const barra = paleta ? COLOR_BARRA[paleta][dark ? "dark" : "light"] : (dark ? "#0b130e" : "#f3f6f1");
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", barra);
}

export function setThemePref(pref) {
  try { localStorage.setItem(KEY, pref); } catch {}
  applyTheme(pref);
}

// Si está en automático, cambia solo cuando el móvil pasa a modo oscuro o claro.
export function watchSystemTheme() {
  const m = media();
  const on = () => getThemePref() === "auto" && applyTheme("auto");
  m?.addEventListener?.("change", on);
  return () => m?.removeEventListener?.("change", on);
}
