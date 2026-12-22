// Registro público: los registros de Actions los puede leer cualquiera. Aquí se les quita lo que identifica a una liga
// o a sus miembros (código, nombres y rutas de Firestore), también en los errores que no escribimos nosotros.
import { formatWithOptions } from "node:util";

const alias = new Map();     // código → «liga 1», «liga 2»… (solo un orden: no se puede deshacer)
const nombres = new Set();   // nombres de ligas y miembros vistos en esta ejecución

const escapar = t => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const palabra = t => new RegExp(`(?<![\\p{L}\\p{N}_])${escapar(t)}(?![\\p{L}\\p{N}_])`, "gu");

// Alias de una liga para el registro; la primera vez que se pide queda apuntado.
export function aliasLiga(codigo) {
  if (!alias.has(codigo)) alias.set(codigo, `liga ${alias.size + 1}`);
  return alias.get(codigo);
}

// Apunta los nombres de una liga y de sus miembros para taparlos si aparecen en algún mensaje.
export function taparNombres(...lista) {
  for (const n of lista) if (typeof n === "string" && n.trim().length > 1 && !/^\d+$/.test(n)) nombres.add(n);
}

// Texto sin rutas de Firestore (llevan el código y a veces el nombre), códigos ni nombres conocidos.
export function limpiar(texto) {
  let t = String(texto).replace(/\b(documents|ligas|usuarios|miembros|juego[A-Z]\w*)\/[^\n"'`»]*/g, "$1/…");
  for (const [codigo, a] of alias) t = t.replace(palabra(codigo), a);
  for (const n of [...nombres].sort((a, b) => b.length - a.length)) t = t.replace(palabra(n), "(nombre)");
  return t;
}

// Hace que toda la consola, y los errores que nadie captura, pasen por limpiar. Se puede llamar más de una vez.
let puesto = false;
export function protegerRegistro() {
  if (puesto) return;
  puesto = true;
  for (const k of ["log", "info", "warn", "error"]) {
    const original = console[k].bind(console);
    console[k] = (...a) => original("%s", limpiar(formatWithOptions({}, ...a)));
  }
  process.on("uncaughtException", e => { console.error(e); process.exit(1); });
}
