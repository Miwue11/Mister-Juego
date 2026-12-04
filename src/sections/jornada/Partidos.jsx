// Pestaña «Partidos» de una jornada: los partidos con los jugadores de cada uno si ya empezó, o el
// calendario por días si aún no (cada partido se abre en una hoja).
import { Empty } from "../../components/Card.jsx";
import { tipoPartido } from "../../../shared/reglas.js";
import { Partido } from "../../components/partido/Partido.jsx";
import { useAbrirJugador } from "../../state/pantallaJugador.js";
import { Calendario } from "./Calendario.jsx";

// Partidos de la jornada elegida en la tira: si ya ha empezado, cada partido con sus jugadores y puntos;
// si aún no, el calendario por días (se abren los jugados y los que ya tienen alineación de Mister).
export function Partidos({ j, pts }) {
  const abrir = useAbrirJugador();
  const n = j.actual?.numero;
  const partidos = j.actual?.partidos || [];
  const empezada = partidos.some(m => m.estado && m.estado !== "fixture" && m.jugadores);
  if (!partidos.length) return <Empty>{j.cargando ? "Cargando…" : "Aún no hay partidos de esta jornada."}</Empty>;
  return (
    <>
      {empezada
        ? partidos.map(m => <Partido key={m.id} j={j} m={m} tipo={tipoPartido(m, partidos)} pts={pts} onVer={id => abrir(id)} />)
        : <Calendario j={j} n={n} partidos={partidos} cargado />}
    </>
  );
}
