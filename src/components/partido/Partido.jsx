// Un partido en la hoja que lo abre: marcador grande y, debajo, sus jugadores con las tres vistas.
import { useState } from "react";
import { Card } from "../Card.jsx";
import { Segmented } from "../Segmented.jsx";
import { VISTAS, vistaPartido } from "../../lib/partidos/vistaPartido.js";
import { JugadoresPartido } from "./JugadoresPartido.jsx";
import { MarcadorPartido } from "./MarcadorPartido.jsx";

export function Partido({ j, m, pts, inicial = "liga" }) {
  const [vista, setVista] = useState(() => vistaPartido(m, null, inicial));
  return (
    <Card>
      <MarcadorPartido j={j} m={m} />
      <Segmented className="seg3" options={VISTAS} value={vista} onChange={setVista} />
      <JugadoresPartido j={j} m={m} pts={pts} vista={vista} />
    </Card>
  );
}
