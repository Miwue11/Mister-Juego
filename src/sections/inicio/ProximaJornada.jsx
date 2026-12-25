// Partidos de la jornada que se juega, bajo la tarjeta principal del inicio.
import { TiraPartidos } from "../../components/partido/TiraPartidos.jsx";

export function ProximaJornada({ j }) {
  return <TiraPartidos j={j} numero={j.actual?.numero} partidos={j.actual?.partidos} />;
}
