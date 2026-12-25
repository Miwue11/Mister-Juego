// Recuerda en este móvil cuándo acaba la espera del PIN de cada nombre, para que el contador siga al recargar.
import { ESPERA_PIN_MS } from "../lib/esperaPin.js";

const clave = (codigo, nombre) => `esperaPin|${codigo}|${nombre}`;
const memoria = new Map(); // por si el móvil no deja guardar

export const finEspera = (codigo, nombre) => {
  const k = clave(codigo, nombre);
  try { return Number(localStorage.getItem(k)) || memoria.get(k) || 0; } catch { return memoria.get(k) || 0; }
};

export function empezarEspera(codigo, nombre) {
  const k = clave(codigo, nombre), hasta = Date.now() + ESPERA_PIN_MS;
  memoria.set(k, hasta);
  try { localStorage.setItem(k, String(hasta)); } catch { /* nada */ }
}
