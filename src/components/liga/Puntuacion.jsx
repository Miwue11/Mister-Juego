// Editor de la fórmula de puntos: atajos con los sistemas típicos, los grupos de fuentes con su peso
// (cada uno en GrupoPuntuacion), el total y la fórmula resultante, y guardar o deshacer.
import { useState } from "react";
import { PRESETS_PUNTUACION, pesosDe, textoPuntuacion } from "../../../shared/reglas.js";
import { GrupoPuntuacion } from "./GrupoPuntuacion.jsx";
import { copia, esValida, esquemaDe, totalGrupos } from "./puntuacion.js";

export function Puntuacion({ actual, guardar }) {
  const inicial = () => copia(pesosDe(actual));
  const [grupos, setGrupos] = useState(inicial);
  const total = totalGrupos(grupos);
  const valido = esValida(grupos);
  const cambiado = JSON.stringify(grupos) !== JSON.stringify(inicial());
  const esquema = esquemaDe(grupos);
  const igualA = e => JSON.stringify(copia(e)) === JSON.stringify(grupos);
  return (
    <div className="puntuacion">
      <h3>Sistema de puntuación</h3>
      <div className="chips">
        {PRESETS_PUNTUACION.map(([t, e]) => <button key={t} type="button" aria-pressed={!!igualA(e)} className={`chip-f ${igualA(e) ? "on" : ""}`} onClick={() => setGrupos(copia(e))}>{t}</button>)}
      </div>
      {grupos.map((g, i) => <GrupoPuntuacion key={i} g={g} i={i} quitable={grupos.length > 1}
        cambiar={n => setGrupos(grupos.map((x, k) => (k === i ? n : x)))} quitar={() => setGrupos(grupos.filter((_, k) => k !== i))} />)}
      {grupos.length < 4 && <div className="btns"><button type="button" className="btn ghost sm" onClick={() => setGrupos([...grupos, { peso: 0, fuentes: { sofascore: 100 } }])}>+ Añadir grupo</button></div>}
      <div className={`row pl total ${total === 100 ? "ok" : "bad"}`}><span>Total de los grupos</span><b>{total} %</b></div>
      {esquema.grupos.length > 0 && <p className="formula">Puntos = {textoPuntuacion(esquema)}</p>}
      {cambiado && <div className="btns"><button className="btn confirma" disabled={!valido} onClick={() => guardar({ grupos: esquema.grupos })}>{valido ? "Guardar puntuación" : "Los % tienen que sumar 100"}</button><button className="btn rechaza" onClick={() => setGrupos(inicial())}>Deshacer</button></div>}
      <p className="note">En directo cuenta SofaScore; los cronistas se suman unas horas después del partido.</p>
    </div>
  );
}
