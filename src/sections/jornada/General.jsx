// Pestaña «General»: clasificación acumulada de la temporada y premios.
import { Card, Empty } from "../../components/Card.jsx";
import { Miembro } from "../../components/ui.jsx";
import { formatMillions } from "../../lib/format.js";
import { memberStyle } from "../../lib/members.js";

// Clasificación general de la temporada.
export function General({ j, pts }) {
  const vivo = pts && !j.jornadaJuego?.cerrada;
  const filas = Object.entries(j.equipos).filter(([, e]) => e.inicio)
    .map(([m, e]) => ({ m, total: (e.total || 0) + (vivo ? pts[m]?.total || 0 : 0), valor: j.valorPlantilla(m) }))
    .sort((a, b) => b.total - a.total || b.valor - a.valor);
  if (!filas.length) return <Empty>Aún no hay equipos.</Empty>;
  return (
    <Card>
      {filas.map((f, i) => (
        <div key={f.m} className={`rank ${f.m === j.me ? "me" : ""}`} style={memberStyle(f.m)}>
          <span className="t-rank">{i + 1}</span>
          <span className="nm"><Miembro m={f.m} /></span>
          <span className="sub">{formatMillions(f.valor)}</span>
          <span className="big">{f.total}</span>
        </div>
      ))}
      {vivo && <p className="note">Incluye la jornada en directo.</p>}
    </Card>
  );
}
