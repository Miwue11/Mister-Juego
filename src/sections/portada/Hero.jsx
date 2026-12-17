// Cabecera de la portada: el estadio bajo la lluvia con el escudo, el título y su texto, y los puntos
// fuertes del juego (que pinta Entrada).
import { Escudo } from "../../components/Escudo.jsx";
import { Estadio } from "./Estadio.jsx";

export const PUNTOS = [
  ["cartera", "50 M", "para empezar"],
  ["reloj", "17:00", "cierra el mercado"],
  ["candado", "Cláusulas", "súbelas como en Mister"],
  ["traspaso", "Ofertas", "y cesiones"],
  ["trofeo", "Premios", "cada jornada"],
  ["urna", "Votos", "para cambiar reglas"]
];

// Cartel de la portada: fondo del estadio, escudo, marca, título y texto.
export function Hero({ titulo, texto }) {
  return (
    <section className="hero">
      <Estadio />
      <div className="hero-txt">
        <Escudo t={92} />
        <p className="hero-marca">La Liguilla</p>
        <h2>{titulo}</h2>
        {texto && <p>{texto}</p>}
      </div>
    </section>
  );
}
