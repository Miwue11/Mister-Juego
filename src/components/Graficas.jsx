// Gráficas de la ficha: puntos de cada jornada (barras) y evolución del valor (línea).
import { formatMillions } from "../lib/format.js";

import { nivelPts as nivel } from "../../shared/reglas.js";

// Barras de puntos por jornada (cada barra abre ese partido).
export function PuntosJornadas({ jornadas, onJornada }) {
  const rows = (jornadas || []).filter(j => j.n != null).sort((a, b) => a.n - b.n);
  if (!rows.length) return null;
  const max = Math.max(6, ...rows.map(j => j.pts || 0));
  const jugadas = rows.filter(j => j.pts != null);
  const total = jugadas.reduce((a, j) => a + j.pts, 0);
  return (
    <div className="gpts">
      <div className="g-h"><span>Puntos por jornada</span><span>{jugadas.length} jugadas · {total} pts</span></div>
      <div className="gpts-row" ref={el => { if (el && !el.dataset.ini) { el.dataset.ini = "1"; el.scrollLeft = el.scrollWidth; } }}>
        {rows.map(j => (
          <button type="button" key={j.n} className="gpt" title={`J${j.n}: ${j.pts ?? "no jugó"}`} aria-label={`Jornada ${j.n}: ${j.pts ?? "no jugó"}. Ver el partido`}
            onClick={onJornada ? () => onJornada(j.n) : undefined} disabled={!onJornada}>
            <span className="v">{j.pts ?? "–"}</span>
            <i className={nivel(j.pts)} style={{ height: `${j.pts == null ? 3 : Math.max(3, (Math.max(0, j.pts) / max) * 56)}px` }} />
            <span className="n">{j.n}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

const W = 320, H = 96, PAD = 4;
// Línea del valor del jugador en los últimos días.
export function ValorGrafica({ valores }) {
  const pts = (valores || []).filter(v => v.v != null);
  if (pts.length < 2) return null;
  const vs = pts.map(p => p.v), min = Math.min(...vs), max = Math.max(...vs), span = max - min || 1;
  const x = i => PAD + (i / (pts.length - 1)) * (W - 2 * PAD);
  const y = v => H - PAD - ((v - min) / span) * (H - 2 * PAD);
  const line = pts.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.v).toFixed(1)}`).join(" ");
  const up = vs[vs.length - 1] >= vs[0];
  return (
    <div className="gval">
      <div className="g-h"><span>Valor</span><span className={up ? "up" : "down"}>{up ? "▲" : "▼"} {formatMillions(Math.abs(vs[vs.length - 1] - vs[0]))}</span></div>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className={up ? "up" : "dn"} role="img" aria-label="Evolución del valor">
        <path d={`${line} L${x(pts.length - 1)},${H} L${x(0)},${H} Z`} className="area" />
        <path d={line} className="line" />
      </svg>
      <div className="g-l"><span>{pts[0].f}</span><span>máx {formatMillions(max)} · mín {formatMillions(min)}</span><span>{pts[pts.length - 1].f}</span></div>
    </div>
  );
}
