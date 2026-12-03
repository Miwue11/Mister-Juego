// Filtros del mercado como los de Mister: por precio y por si el jugador es libre o lo vende un miembro.

// Tramos de precio: [etiqueta, mínimo, máximo] en euros.
export const PRECIOS = [["Todos", 0, Infinity], ["0–1 M", 0, 1e6], ["1–5 M", 1e6, 5e6], ["5–10 M", 5e6, 10e6], ["+10 M", 10e6, Infinity]];
// Origen: [etiqueta, condición sobre el jugador del mercado].
export const ORIGENES = [["Todos", () => true], ["Libres", p => !p.vendedor], ["De miembros", p => !!p.vendedor]];

// ¿Pasa el jugador los filtros de precio (índice en PRECIOS) y origen (índice en ORIGENES)?
export const pasaFiltros = (p, precio, origen) =>
  p.valor >= PRECIOS[precio][1] && p.valor < PRECIOS[precio][2] && ORIGENES[origen][1](p);
