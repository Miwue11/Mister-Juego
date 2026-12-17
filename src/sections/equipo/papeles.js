// Papeles de un jugador en la alineación: etiqueta, estilo y orden en las listas de cambio.
export const PAPEL = {
  titular: { texto: "Titular", cls: "v", orden: 0 },
  banquillo: { texto: "Banquillo", cls: "a", orden: 1 },
  fuera: { texto: "No convocado", cls: "", orden: 2 }
};

// Jugadores de tu plantilla de ese puesto con los que se puede cambiar (sin los cedidos a otros):
// primero los del banquillo, luego los de fuera y al final los titulares; dentro, por media y valor.
export function opcionesCambio(plantilla, pos, excluir, rol) {
  return plantilla
    .filter(p => p.pos === pos && p.id !== excluir && !p.cedidoA)
    .map(p => ({ p, rol: rol(p.id) }))
    .sort((x, y) => orden(x.rol) - orden(y.rol) || (y.p.avg || 0) - (x.p.avg || 0) || y.p.valor - x.p.valor);
}
const orden = r => (r === "titular" ? 3 : PAPEL[r].orden);
