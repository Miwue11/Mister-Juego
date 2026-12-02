// Tema de la app: "light", "dark" o "auto" (sigue al móvil). Se guarda en este dispositivo.
const KEY = "tema";
const KEY_P = "colores";

// Paletas de colores (los estilos están en styles/paletas.css, con data-paleta). barra = color de la barra del
// sistema en claro y en oscuro (el de la cabecera).
export const PALETAS = [
  { id: "oliva", nombre: "Oliva", fondo: "#121510", acento: "#9cc251", barra: ["#1a1d17", "#0b0d0a"] },
  { id: "neon", nombre: "Verde neón", fondo: "#0e1120", acento: "#20d38c", barra: ["#141a2e", "#090b16"] },
  { id: "granate", nombre: "Granate", fondo: "#170f12", acento: "#e2566e", barra: ["#1f1416", "#0e090b"] },
  { id: "celeste", nombre: "Celeste", fondo: "#0e1519", acento: "#6ec1f0", barra: ["#14202a", "#080d10"] },
  { id: "grafito", nombre: "Grafito", fondo: "#111111", acento: "#e8e8e8", barra: ["#1a1a1a", "#080808"] },
  { id: "oro", nombre: "Oro", fondo: "#13120e", acento: "#e6c46a", barra: ["#1d1b14", "#0b0a07"] },
];

// Paleta guardada en este móvil (oliva si no hay).
export function getPaletaPref() {
  try { const p = localStorage.getItem(KEY_P); return PALETAS.some(x => x.id === p) ? p : "oliva"; } catch { return "oliva"; }
}
// Guarda la paleta y la aplica.
export function setPaletaPref(id) {
  try { localStorage.setItem(KEY_P, id); } catch {}
  applyTheme();
}

const media = () => window.matchMedia?.("(prefers-color-scheme: dark)");

// Tema guardado en este móvil (auto si no hay).
export function getThemePref() {
  try { return localStorage.getItem(KEY) || "auto"; } catch { return "auto"; }
}

// Aplica tema y paleta a la página y a la barra del sistema.
export function applyTheme(pref = getThemePref()) {
  const dark = pref === "dark" || (pref === "auto" && !!media()?.matches);
  const pal = PALETAS.find(x => x.id === getPaletaPref()) || PALETAS[0];
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  if (pal.id === "oliva") delete document.documentElement.dataset.paleta; else document.documentElement.dataset.paleta = pal.id;
  // Color de la barra del sistema = el de la cabecera.
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", pal.barra[dark ? 1 : 0]);
}

// Guarda el tema y lo aplica.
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
