// Cambio de valor de hoy de un jugador, para ordenar por «Sube hoy». Sin valor anterior no hay subida.
export const subidaDeHoy = p => (p.vp ? (p.v || 0) - p.vp : 0);
