// Penaltis lanzados por jugador, leídos del tipo de jugada («penalty---scored/missed/saved»). No dependen de que ESPN mande
// coordenadas de los remates. Sin jugadas en el partido devuelve null (no un cero: no se sabe).
import { normalizar } from "./texto.mjs";

const LANZADO = /^penalty---(scored|missed|saved)/;

export function penaltisLanzadosDe(jugadas) {
  if (!jugadas.length) return null;
  const por = new Map();
  for (const j of jugadas) {
    const resultado = j.play?.type?.type?.match(LANZADO)?.[1];
    const nombre = j.play?.participants?.[0]?.athlete?.displayName;
    if (!resultado || !nombre) continue;
    const k = normalizar(nombre);
    if (!por.has(k)) por.set(k, { marcados: 0, fallados: 0 });
    por.get(k)[resultado === "scored" ? "marcados" : "fallados"]++;
  }
  return por;
}
