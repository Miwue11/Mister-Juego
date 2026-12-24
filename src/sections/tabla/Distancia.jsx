// Puntos que le faltan a un miembro para alcanzar al primero, en negativo («−50»); «0» si va empatado con él.

export function Distancia({ puntos }) {
  return (
    <span className="tabla-dist">
      <span aria-hidden="true">{puntos > 0 ? `−${puntos}` : "0"}</span>
      <span className="sr-only">a {puntos} puntos del primero</span>
    </span>
  );
}
