// Clasificación de una jornada: tira para elegirla, puntos de cada uno y acceso a la sección Jornada
// (partidos, puntos de cada jugador y comodín).
import { Card } from "../../components/Card.jsx";
import { formatMoney } from "../../lib/format.js";
import { TiraJornadas } from "../jornada/TiraJornadas.jsx";
import { FilaTabla } from "./FilaTabla.jsx";
import { Podio } from "./Podio.jsx";

// Lista de la jornada elegida; tocar a alguien abre su once con los puntos.
export function TablaJornada({ j0, j, n, pts, onSel, onMiembro, goTo }) {
  const miembros = Object.entries(j0.equipos).filter(([, e]) => e.inicio).map(([m]) => m);
  const filas = miembros.map(m => {
    const al = pts?.[m]?.al || j0.equipos[m].alineacion || {};
    return { m, pts: pts?.[m]?.total, titulares: (al.titulares || []).length, valor: al.valor || j0.valorPlantilla(m) };
  }).sort((a, b) => (b.pts ?? -1e9) - (a.pts ?? -1e9) || b.valor - a.valor);
  return (
    <>
      <TiraJornadas cal={j0.calendario?.jornadas} sel={n} onSel={onSel} actual={j0.actual?.numero} />
      {pts && <Podio filas={filas} onMiembro={onMiembro} />}
      <Card className="tabla">
        {filas.map((f, i) => (
          <FilaTabla key={f.m} puesto={pts ? i + 1 : "–"} m={f.m} me={j0.me} pts={f.pts}
            sub={`${f.titulares}/11 jugadores · ${formatMoney(f.valor)}`} onClick={() => onMiembro(f.m)} />
        ))}
        {!pts && <p className="note">La jornada {n} aún no ha empezado: los onces se fijan con el primer partido.</p>}
      </Card>
      <button className="btn ghost tabla-ir" onClick={() => goTo("jornada", { n })}>Partidos y puntos de la jornada {n}</button>
    </>
  );
}
