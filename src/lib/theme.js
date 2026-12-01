// Tema de la app: "light", "dark" o "auto" (sigue al móvil). Se guarda en este dispositivo.
const KEY = "tema";
const media = () => window.matchMedia?.("(prefers-color-scheme: dark)");

export function getThemePref() {
  try { return localStorage.getItem(KEY) || "auto"; } catch { return "auto"; }
}

export function applyTheme(pref = getThemePref()) {
  const dark = pref === "dark" || (pref === "auto" && !!media()?.matches);
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  // Color de la barra del sistema = el de la cabecera (grafito en los dos modos).
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", dark ? "#0b0d0a" : "#1a1d17");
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

// Quien probó la paleta con ?paleta=oliva guardó una marca: ya no hace falta.
try { localStorage.removeItem("paleta"); } catch { /* sin almacenamiento */ }
