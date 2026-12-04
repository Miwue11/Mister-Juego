// Estado de un jugador (jugó, no jugó, lesionado) y su punto de color.


// Fila de jugador al estilo Mister: foto con puesto, nombre, equipo y rival, racha, puntos y media; a la derecha lo que haga falta.
// Semáforo del jugador: rojo lesionado, ámbar no jugó la última jornada, verde jugó.
export function estadoJugador(p) {
  if (!p) return null;
  if (p.les) return ["rojo", `Lesionado: ${p.les}`];
  const r = p.r || [];
  if (!r.length) return null;
  return r[r.length - 1] == null ? ["ambar", "No jugó la última jornada"] : ["verde", "Jugó la última jornada"];
}

// Punto de color con el estado del jugador (jugó, duda, lesionado, sancionado…).
export function Semaforo({ p }) {
  const e = estadoJugador(p);
  return e ? <span className={`semaforo ${e[0]}`} role="img" aria-label={e[1]} title={e[1]} /> : null;
}
