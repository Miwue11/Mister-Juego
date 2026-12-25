// Barras de puntos por jornada de la ficha (cada barra abre ese partido).
import { Eventos } from "./partido/Eventos.jsx";
import { FlechaCambio, TEXTO_CAMBIO } from "./FlechaCambio.jsx";
import { cambioDe } from "../lib/partidos/cambios.js";
import { nivelPts as nivel } from "../../shared/reglas.js";

export function PuntosJornadas({ jornadas, onJornada }) {
  const rows = (jornadas || []).filter(j => j.n != null).sort((a, b) => a.n - b.n);
  if (!rows.length) return null;
  const max = Math.max(6, ...rows.map(j => j.pts || 0));
  const jugadas = rows.filter(j => j.pts != null);
  const total = jugadas.reduce((a, j) => a + j.pts, 0);
  return (
    <div className="gpts">
      <div className="g-h"><span>Puntos por jornada</span><span>{jugadas.length} jugadas, {total} pts</span></div>
      <div className="gpts-row" ref={el => { if (el && !el.dataset.ini) { el.dataset.ini = "1"; el.scrollLeft = el.scrollWidth; } }}>
        {rows.map(j => {
          const cambio = cambioDe(j.ev);
          const texto = [j.pts ?? "no jugó", TEXTO_CAMBIO[cambio]].filter(Boolean).join(". ");
          return (
          <button type="button" key={j.n} className="gpt" title={`J${j.n}: ${texto}`} aria-label={`Jornada ${j.n}: ${texto}. Ver el partido`}
            onClick={onJornada ? () => onJornada(j.n) : undefined} disabled={!onJornada}>
            <span className="v">{j.pts ?? "–"}</span>
            <i className={nivel(j.pts)} style={{ height: `${j.pts == null ? 3 : Math.max(3, (Math.max(0, j.pts) / max) * 56)}px` }} />
            <span className="n">{j.n}</span>
            <span className="gpt-t"><FlechaCambio cambio={cambio} /><Eventos ev={j.ev} soloTarjetas /></span>
          </button>
          );
        })}
      </div>
    </div>
  );
}
