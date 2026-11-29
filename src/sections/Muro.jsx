// Muro de la liga: fichajes, ventas, clausulazos, cesiones, votaciones y jornadas.
import { Card, Empty } from "../components/Card.jsx";
import { Foto } from "../components/ui.jsx";
import { useColeccion } from "../hooks/useColeccion.js";
import { formatWhen } from "../lib/format.js";
import { memberStyle } from "../lib/members.js";
import { useJuego } from "../state/JuegoProvider.jsx";

const ICONO = { fichaje: "🤝", clausulazo: "💥", venta: "💸", traspaso: "🔁", cesion: "🔄", cierre: "🔔", jornada: "🏆", propuesta: "🗳️", voto: "🗳️" };

export function Muro() {
  const j = useJuego();
  const rows = useColeccion("juegoEventos", { order: { field: "ts", dir: "desc" }, max: 120 }).filter(e => e.publico).slice(0, 80);
  if (!rows.length) return <Empty>Aún no ha pasado nada.</Empty>;
  return (
    <Card>
      {rows.map(e => (
        <div key={e.id} className="muro" style={memberStyle(e.autor)}>
          {e.jugador ? <Foto p={{ ...j.porId[e.jugador], id: e.jugador }} /> : <span className="muro-ic">{ICONO[e.tipo] || "•"}</span>}
          <div className="muro-t">
            <span>{e.jugador && <span aria-hidden="true">{ICONO[e.tipo]} </span>}{e.texto}</span>
            <span className="sub">{formatWhen(e.ts)}</span>
          </div>
        </div>
      ))}
    </Card>
  );
}
