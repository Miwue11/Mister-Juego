// Cabecera de la portada: título, texto y los puntos fuertes del juego.


export const PUNTOS = [
  ["💰", "50 M", "para empezar"],
  ["🕔", "17:00", "cierra el mercado"],
  ["🔒", "Cláusulas", "subir cuesta el doble"],
  ["🤝", "Ofertas", "y cesiones"],
  ["🏆", "Premios", "cada jornada"],
  ["🗳️", "Votos", "para cambiar reglas"]
];

// Título grande con su texto debajo.
export function Hero({ titulo, texto }) {
  return (
    <section className="hero">
      <div className="hero-ball" aria-hidden="true">⚽</div>
      <h2>{titulo}</h2>
      {texto && <p>{texto}</p>}
    </section>
  );
}
