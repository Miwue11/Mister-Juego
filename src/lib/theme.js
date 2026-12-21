// Tema de la app: "light", "dark" o "auto" (sigue al móvil). Se guarda en este dispositivo.
const KEY = "tema";
const KEY_P = "colores";

// Paletas de colores (los estilos están en styles/paletas.css, con data-paleta). barra = color de la barra del
// sistema en claro y en oscuro (el de la cabecera).
export const PALETAS = [
  { id: "noche", nombre: "Noche de estadio", fondo: "#0e1419", acento: "#f2b544", barra: ["#0b2230", "#0b2230"] },
  { id: "lluvia", nombre: "Tarde de lluvia", fondo: "#132a1b", acento: "#e08d56", barra: ["#1d3a24", "#132a1b"] },
  { id: "cuero", nombre: "Cuero y hierba", fondo: "#2b1a10", acento: "#e29a5c", barra: ["#3a2416", "#2b1a10"] },
];
// La que se usa si no se ha elegido ninguna (o la guardada ya no existe, como las paletas antiguas).
export const PALETA_DEF = "noche";
// La de los tokens base de tema.css: no lleva data-paleta.
const PALETA_BASE = "lluvia";

// Paleta guardada en este móvil (Noche de estadio si no hay).
export function getPaletaPref() {
  try { const p = localStorage.getItem(KEY_P); return PALETAS.some(x => x.id === p) ? p : PALETA_DEF; } catch { return PALETA_DEF; }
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
  if (pal.id === PALETA_BASE) delete document.documentElement.dataset.paleta; else document.documentElement.dataset.paleta = pal.id;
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
