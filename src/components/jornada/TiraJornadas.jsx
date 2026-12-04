// Tira deslizable de jornadas (J1–J38): la fecha si falta o «en juego»; se centra en la elegida.
import { bloqueJornada } from "../../../shared/reglas.js";
import { enDirecto, diaCorto } from "../../lib/partidos/partidos.js";

// Tira de jornadas (J1…J38) para elegir cuál ver: la elegida subrayada, la fecha si está
// por jugar, punto rojo si hay algún partido en directo y la fecha en amarillo si empieza con partidos adelantados.
export function TiraJornadas({ cal, sel, onSel, actual }) {
  const nums = [...new Set([...Object.keys(cal || {}).map(Number), actual].filter(Boolean))].sort((a, b) => a - b);
  const ahora = Date.now();
  return (
    <div className="tira" role="tablist" aria-label="Jornadas" ref={el => {
      if (!el) return;
      const b = el.querySelector(".tj.on");
      if (b && el.dataset.sel !== String(sel)) { el.dataset.sel = String(sel); el.scrollLeft = b.offsetLeft - el.clientWidth / 2 + b.clientWidth / 2; }
    }}>
      {nums.map(n => {
        const ps = cal?.[n]?.partidos || [];
        const ts = ps.map(p => p.ts).filter(t => t > 0);
        const jugada = ps.length && ps.every(p => p.estado === "played" || !(p.ts > ahora - 30 * 864e5) && p.estado !== "fixture");
        const vivo = ps.some(enDirecto);
        const b = bloqueJornada(ps);
        const adl = b.adelantados.length > 0 && b.principal.some(p => p.ts > ahora);
        const sub = vivo ? "en juego" : jugada ? "" : ts.length ? diaCorto(Math.min(...ts)) : "";
        return (
          <button key={n} type="button" role="tab" aria-selected={n === sel} className={`tj ${n === sel ? "on" : ""} ${adl ? "adl" : ""} ${jugada ? "hecha" : ""}`}
            onClick={() => onSel(n)} title={adl ? `Jornada ${n}: empieza con partidos adelantados` : `Jornada ${n}`}>
            <b>{n}</b><small>{sub}{vivo && <i className="vivo-dot" aria-hidden="true" />}</small>
          </button>
        );
      })}
    </div>
  );
}
