// Cabecera de la portada: título, texto y los puntos fuertes del juego.
import { Icono } from "../../components/Iconos.jsx";


export const PUNTOS = [
  ["cartera", "50 M", "para empezar"],
  ["reloj", "17:00", "cierra el mercado"],
  ["candado", "Cláusulas", "súbelas como en Mister"],
  ["traspaso", "Ofertas", "y cesiones"],
  ["trofeo", "Premios", "cada jornada"],
  ["urna", "Votos", "para cambiar reglas"]
];

// Título grande con su texto debajo.
export function Hero({ titulo, texto }) {
  return (
    <section className="hero">
      <div className="hero-ball"><Icono n="balon" /></div>
      <h2>{titulo}</h2>
      {texto && <p>{texto}</p>}
    </section>
  );
}
