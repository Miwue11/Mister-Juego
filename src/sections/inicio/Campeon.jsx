// Tarjeta de inicio al acabar la temporada: el trofeo da una vuelta y debajo, el campeón. Tocarla abre la clasificación.
import trofeo from "../../assets/trofeo/trofeo.webp";
import trofeoFijo from "../../assets/trofeo/trofeo-fijo.webp";
import { campeonDe } from "../../lib/campeon.js";
import { displayName } from "../../lib/format.js";

// Nada hasta que haya campeón.
export function Campeon({ j, goTo }) {
  const filas = Object.entries(j.equipos).filter(([, e]) => e.inicio)
    .map(([m]) => ({ m, total: j.totalDe(m), valor: j.valorPlantilla(m) }));
  const c = campeonDe(j.temporada, j.jornadasPendientes, filas);
  if (!c) return null;
  return (
    <button type="button" className="act-card campeon" onClick={() => goTo("tabla")}>
      <picture>
        <source media="(prefers-reduced-motion: reduce)" srcSet={trofeoFijo} />
        <img src={trofeo} width="160" height="196" alt="Trofeo de La Liguilla" />
      </picture>
      <span className="campeon-etiqueta">{c.m === j.me ? "Eres el campeón" : "Campeón de la liga"}</span>
      <b className="campeon-nombre">{displayName(c.m)}</b>
      <span className="campeon-pts">{String(c.total).replace(".", ",")} puntos</span>
    </button>
  );
}
