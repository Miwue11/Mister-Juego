// Tema de la app en este móvil: claro, oscuro o automático, y la paleta de colores.
import { useState } from "react";
import { PALETAS, getPaletaPref, getThemePref, setPaletaPref, setThemePref } from "../../lib/theme.js";

// Claro / Oscuro / Auto y las paletas de colores (Noche de estadio por defecto).
export function Tema() {
  const [t, setT] = useState(getThemePref());
  const [pal, setPal] = useState(getPaletaPref());
  const ops = [["light", "Claro"], ["dark", "Oscuro"], ["auto", "Auto"]];
  return (
    <>
      <div className="seg seg3">{ops.map(([v, l]) => <button key={v} type="button" aria-pressed={t === v} className={t === v ? "on" : ""} onClick={() => { setT(v); setThemePref(v); }}>{l}</button>)}</div>
      <div className="paletas" role="radiogroup" aria-label="Colores">
        {PALETAS.map(p => (
          <button key={p.id} type="button" role="radio" aria-checked={pal === p.id} className={`paleta ${pal === p.id ? "on" : ""}`}
            onClick={() => { setPal(p.id); setPaletaPref(p.id); }}>
            <i aria-hidden="true"><span style={{ background: p.fondo }} /><span style={{ background: p.acento }} /></i>
            {p.nombre}
          </button>
        ))}
      </div>
    </>
  );
}
