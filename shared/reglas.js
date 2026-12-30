// Reglas del juego. Funciones puras: las usan la app y el árbitro (sync/arbitro.mjs) por igual.

export const MAX_MIEMBROS = 12;
// Las reglas viven por partes en la carpeta reglas/; este archivo las junta para importarlas de un sitio.
export * from "./reglas/liga.js";
export * from "./reglas/valor-clausulas.js";
export * from "./reglas/mercado.js";
export * from "./reglas/puntuacion.js";
export * from "./reglas/alineacion.js";
export * from "./reglas/jornadas.js";
export * from "./reglas/votaciones.js";
export * from "./reglas/onceIdeal.js";
export * from "./reglas/avisos.js";
export * from "./reglas/lesiones.js";
export * from "./reglas/altas-bajas.js";
export * from "./reglas/cronica.js";
export * from "./reglas/temporada.js";
