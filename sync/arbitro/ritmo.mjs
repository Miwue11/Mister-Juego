// Ritmo del árbitro: decide si a una liga le toca pasada completa o puede esperar (la cuota diaria gratuita de Firestore es limitada).
// Pasada «caliente» (cada ~10 min): partidos en juego o recién acabados, y alrededor de las tandas del mercado (5:00 y 17:00).
// Pasada «fría»: como mucho cada MIN_FRIA minutos. Lógica pura, sin Firestore.
import { HORAS_OFERTA, proximoCierre } from "../../shared/reglas.js";

export const MIN_FRIA = 40;
const ANTES_PARTIDO = 30 * 60e3, DESPUES_PARTIDO = 4 * 36e5;
const ANTES_TANDA = 15 * 60e3, DESPUES_TANDA = 30 * 60e3;

// Marcas de tiempo de todos los partidos del calendario ({ n: { partidos: [{ ts }] } }).
export const horasDePartidos = calendario => Object.values(calendario || {}).flatMap(c => (c?.partidos || []).map(p => p.ts)).filter(t => t > 0);

// ¿Hay algún partido empezando, en juego o recién acabado?
export const hayPartidoCerca = (horas, ahora) => horas.some(t => ahora >= t - ANTES_PARTIDO && ahora <= t + DESPUES_PARTIDO);

// ¿Estamos justo antes o después de una tanda del mercado (cierre y ofertas de la liga)?
export const cercaDeTanda = ahora => HORAS_OFERTA.some(h => proximoCierre(ahora, h) - ahora <= ANTES_TANDA || ahora - proximoCierre(ahora - 864e5, h) <= DESPUES_TANDA);

// ¿Le toca pasada completa a una liga activa? `ultima` es la hora de su última revisión (0 si nunca).
export const tocaPasada = ({ ahora, ultima, horas }) => !ultima || ahora - ultima >= MIN_FRIA * 60e3 || hayPartidoCerca(horas, ahora) || cercaDeTanda(ahora);
