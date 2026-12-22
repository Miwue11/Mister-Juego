// Clasificación general: puntos de la temporada (con la jornada en directo sumada) y lo que lleva cada uno en ella.
import { Card, Empty } from "../../components/Card.jsx";
import { formatMoney } from "../../lib/format.js";
import { FilaTabla } from "./FilaTabla.jsx";
import { Podio } from "./Podio.jsx";

// Lista general; tocar a alguien abre su equipo.
export function TablaGeneral({ j, pts, onMiembro }) {
  const vivo = pts && !j.jornadaJuego?.cerrada;
  const filas = Object.entries(j.equipos).filter(([, e]) => e.inicio)
    .map(([m]) => ({ m, total: j.totalDe(m) + (vivo ? pts[m]?.total || 0 : 0), jornada: pts?.[m]?.total, valor: j.valorPlantilla(m), n: j.plantillaDe(m).filter(p => !p.cedidoA).length }))
    .sort((a, b) => b.total - a.total || b.valor - a.valor);
  if (!filas.length) return <Empty>Aún no hay equipos.</Empty>;
  // Antes de que nadie puntúe, el podio y el farolillo no dicen nada: se esconden.
  const empezada = filas.some(f => f.total !== 0);
  return (
    <>
    {empezada && <Podio filas={filas} onMiembro={onMiembro} />}
    <Card className="tabla">
      {filas.map((f, i) => (
        <FilaTabla key={f.m} puesto={i + 1} m={f.m} me={j.me} pts={f.total} extra={vivo ? f.jornada : null} ultimo={empezada && filas.length > 3 && i === filas.length - 1}
          sub={`${f.n} jugadores, ${formatMoney(f.valor)}`} onClick={() => onMiembro(f.m)} />
      ))}
      {vivo && <p className="note">Con la jornada {j.actual?.numero} en directo</p>}
      {j.jornadasPendientes.length > 0 && <p className="note">Con la jornada {j.jornadasPendientes.join(" y ")} pendiente de cierre</p>}
    </Card>
    </>
  );
}
