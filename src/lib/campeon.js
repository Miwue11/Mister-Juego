// Quién es el campeón de la liga: solo cuando ya se ha cerrado la última jornada de LaLiga y no queda ninguna por sumar.
export const ULTIMA_JORNADA = 38;

// filas: [{ m, total, valor }]. Devuelve la fila del primero (mismo desempate que la clasificación) o null.
export function campeonDe(temporada, pendientes, filas) {
  if (!(temporada?.hasta >= ULTIMA_JORNADA) || pendientes.length) return null;
  const [primero] = [...filas].sort((a, b) => b.total - a.total || b.valor - a.valor);
  return primero?.total > 0 ? primero : null;
}
