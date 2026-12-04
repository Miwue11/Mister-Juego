// Un grupo del sistema de puntuación: su peso en el total, qué fuentes entran y el % de cada una.
import { Icono } from "../Iconos.jsx";
import { CORTO, FUENTES } from "../../../shared/reglas.js";
import { igualar, porcentaje, sumaDentro } from "./puntuacion.js";

export function GrupoPuntuacion({ g, i, quitable, cambiar, quitar }) {
  const dentro = Object.keys(g.fuentes);
  // Mete o saca una fuente del grupo y reparte el 100 % a partes iguales entre las que queden.
  const alternar = k => {
    const nuevas = dentro.includes(k) ? dentro.filter(x => x !== k) : [...dentro, k];
    cambiar({ ...g, fuentes: nuevas.length ? igualar(nuevas) : {} });
  };
  return (
    <div className="grupo">
      <div className="grupo-cab">
        <b>Grupo {i + 1}</b>
        <span className="pct"><input aria-label={`Peso del grupo ${i + 1}`} type="number" inputMode="numeric" min="0" max="100" value={g.peso} onChange={e => cambiar({ ...g, peso: porcentaje(e.target.value) })} /> % del total</span>
        {quitable && <button type="button" className="btn ghost sm" aria-label={`Quitar grupo ${i + 1}`} onClick={quitar}><Icono n="cruz" /></button>}
      </div>
      <div className="chips">
        {Object.keys(FUENTES).map(k => <button key={k} type="button" className={`chip-f ${dentro.includes(k) ? "on" : ""}`} aria-pressed={dentro.includes(k)} onClick={() => alternar(k)}>{CORTO[k]}</button>)}
      </div>
      {dentro.length > 1 && (
        <>
          {dentro.map(k => (
            <div key={k} className="row pl opcion">
              <label htmlFor={`g${i}-${k}`} className="sub">{FUENTES[k]}</label>
              <span className="pct"><input id={`g${i}-${k}`} type="number" inputMode="numeric" min="1" max="100" value={g.fuentes[k]} onChange={e => cambiar({ ...g, fuentes: { ...g.fuentes, [k]: porcentaje(e.target.value) } })} /> %</span>
            </div>
          ))}
          <div className={`row pl total ${sumaDentro(g) === 100 ? "ok" : "bad"}`}><span className="sub">Dentro del grupo</span><b>{sumaDentro(g)} %</b></div>
        </>
      )}
      {!dentro.length && <p className="note err">Elige al menos una fuente.</p>}
    </div>
  );
}
