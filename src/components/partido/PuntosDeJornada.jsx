// Puntos de un jugador en una jornada cualquiera, con su desglose por fuentes. Carga esa jornada y
// muestra la hoja de puntos del jugador (la abre su perfil al tocar una barra de la gráfica de puntos).
import { useJuego } from "../../state/JuegoProvider.jsx";
import { useJornadaVista } from "../../state/jornadaVista.js";
import { PuntosJugador } from "./PuntosJugador.jsx";

export function PuntosDeJornada({ n, id, onClose }) {
  const j = useJornadaVista(useJuego(), n);
  return <PuntosJugador j={j} id={id} onClose={onClose} />;
}
