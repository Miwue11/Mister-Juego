// Un partido en la lista de la jornada: marcador en una línea y sus jugadores en la vista elegida arriba.
import { Card } from "../../components/Card.jsx";
import { JugadoresPartido } from "../../components/partido/JugadoresPartido.jsx";
import { MarcadorPartido } from "../../components/partido/MarcadorPartido.jsx";
import { fecha } from "../../lib/partidos/partidos.js";

export function PartidoJornada({ j, m, tipo, pts, vista }) {
  return (
    <Card>
      {tipo && <p className="note">{tipo === "adelantado" ? `Adelantado, ${fecha(m.ts)}` : `Aplazado${m.ts ? `, ${fecha(m.ts)}` : ""}`}</p>}
      <MarcadorPartido j={j} m={m} compacto />
      <JugadoresPartido j={j} m={m} pts={pts} vista={vista} />
    </Card>
  );
}
