// Cabecera de la portada: el estadio bajo la lluvia con el escudo, el título y su texto, y los puntos
// fuertes del juego (que pinta Entrada).
import { Escudo } from "../../components/Escudo.jsx";
import { Estadio } from "./Estadio.jsx";

// Lo que tiene toda liga; las cifras (saldo, hora de cierre, premios…) las elige cada liga al crearse.
export const PUNTOS = [
  ["escudo", "A medida", "saldo, mercado y premios"],
  ["reloj", "Mercado", "pujas cada día"],
  ["candado", "Cláusulas", "y clausulazos"],
  ["traspaso", "Ofertas", "y cesiones"],
  ["trofeo", "Premios", "cada jornada"],
  ["estrella", "Once ideal", "de cada jornada"]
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
