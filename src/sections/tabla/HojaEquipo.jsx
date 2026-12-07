// Hoja con el equipo de un miembro al tocarlo en la clasificación: su once en el campo con los puntos de
// cada jugador, jornada a jornada, como en Mister (sin once fijado, su equipo actual).
import { Hoja } from "../../components/ui.jsx";
import { displayName } from "../../lib/format.js";
import { PuntosMiembro } from "./PuntosMiembro.jsx";

export function HojaEquipo({ m, n, onClose }) {
  return (
    <Hoja title={displayName(m)} onClose={onClose}>
      <PuntosMiembro m={m} n0={n} />
    </Hoja>
  );
}
