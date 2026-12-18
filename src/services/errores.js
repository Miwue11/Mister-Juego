// Contador de errores de los móviles por código (ligas/{c}/juegoErrores/{código}): sin nombres ni datos
// personales, solo cuántas veces, cuándo fue la última y en qué versión. El árbitro lo resume en su registro.
/* global __VERSION__ */
import { doc, increment, serverTimestamp, setDoc } from "firebase/firestore";
import { db } from "../config/firebase.js";

const VERSION = typeof __VERSION__ === "string" ? __VERSION__.slice(0, 7) : "dev";
const ESPERA = 60000;          // como mucho un aviso por minuto y código en cada móvil
const ultimos = new Map();     // código → ms del último aviso desde este móvil

// Código corto y limpio del error («permission-denied», «unavailable», «otro»…).
export const codigoDe = e => String(e?.code || e?.name || "otro").toLowerCase().replace(/[^a-z0-9-]/g, "-").slice(0, 40) || "otro";

// ¿Ya se avisó de este código hace menos de un minuto?
function reciente(codigo) {
  const ahora = Date.now();
  if (ahora - (ultimos.get(codigo) || 0) < ESPERA) return true;
  ultimos.set(codigo, ahora);
  return false;
}

// Suma 1 al contador del código en la liga; si no se puede (sin red, sin permiso), se olvida.
export function contarError(liga, e) {
  if (!liga) return;
  const codigo = codigoDe(e);
  if (reciente(codigo)) return;
  setDoc(doc(db, `ligas/${liga}/juegoErrores/${codigo}`), { n: increment(1), ts: serverTimestamp(), v: VERSION }, { merge: true }).catch(() => {});
}
