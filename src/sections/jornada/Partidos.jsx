// Pestaña «Partidos» de una jornada: los partidos con los jugadores de cada uno si ya empezó, o el
// calendario por días si aún no (cada partido se abre en una hoja).
import { useState } from "react";
import { Empty } from "../../components/Card.jsx";
import { tipoPartido } from "../../../shared/reglas.js";
import { vistaPartido } from "../../lib/partidos/vistaPartido.js";
import { Calendario } from "./Calendario.jsx";
import { PartidoJornada } from "./PartidoJornada.jsx";
import { SelectorVista } from "./SelectorVista.jsx";

// Partidos de la jornada elegida en la tira: si ya ha empezado, cada partido con sus jugadores y puntos;
// si aún no, el calendario por días (se abren los jugados y los que ya tienen alineación de Mister).
// La vista elegida vale para todos; hasta que se elige, cada partido sale en la suya de entrada.
export function Partidos({ j, pts }) {
  const [vista, setVista] = useState(null);
  const n = j.actual?.numero;
  const partidos = j.actual?.partidos || [];
  const empezada = partidos.some(m => m.estado && m.estado !== "fixture" && m.jugadores);
  if (!partidos.length) return <Empty>{j.cargando ? "Cargando…" : "Aún no hay partidos de esta jornada."}</Empty>;
  if (!empezada) return <Calendario key={n} j={j} n={n} partidos={partidos} cargado />;
  return (
    <>
      <SelectorVista value={vista ?? "liga"} onChange={setVista} />
      {partidos.map(m => <PartidoJornada key={m.id} j={j} m={m} tipo={tipoPartido(m, partidos)} pts={pts} vista={vistaPartido(m, vista)} />)}
    </>
  );
}
