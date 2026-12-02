// Opciones de la liga y sistema de puntuación (las elige el admin).
import { useState } from "react";
import { doc, setDoc } from "firebase/firestore";
import { db } from "../../config/firebase.js";
import { Card } from "../../components/Card.jsx";
import { useAccion } from "../../hooks/useAccion.js";
import { CONFIG_INICIAL, CORTO, FUENTES, OPCIONES, PRESETS_PUNTUACION, opcionValida, pesosDe, textoPuntuacion } from "../../../shared/reglas.js";

// Opciones de la liga (solo admin). En la sala de espera se eligen todas las reglas para el arranque;
// con la liga en marcha solo se tocan las que no mueven dinero de nadie.
const GRUPOS = [
  ["Dinero", ["saldoInicial", "pujaExtraPct", "salarios", "salarioPct", "ventaInmediata", "ventaPct"]],
  ["Mercado", ["tamMercado", "cierreHora", "ofertaMaquina", "maxPlantilla", "ofertaHoras"]],
  ["Cláusulas", ["clausulaPct", "subidaPct", "blindajeHoras", "clausulasEnJornada"]],
  ["Jornada", ["capitan", "capitanAuto", "onceAuto", "suplentes", "comodines", "negativoCero"]],
  ["Premios", ["premio1", "premioPaso", "premioMin", "premioIdeal"]]
];
const EN_JUEGO = ["ofertaMaquina", "onceAuto", "capitanAuto", "capitan", "salarios", "salarioPct"];
// Millones para los campos de opciones (50 000 000 → «50»).
export const M = n => (n / 1e6).toLocaleString("es-ES", { maximumFractionDigits: 1 });

// Una opción de la liga con su control (sí/no, número o lista).
function Opcion({ k, v, guardar }) {
  const o = OPCIONES[k];
  const id = `op-${k}`;
  let control;
  if (o.tipo === "bool") control = <select id={id} value={v ? "si" : "no"} onChange={e => guardar(k, e.target.value === "si")}><option value="si">Sí</option><option value="no">No</option></select>;
  else if (o.tipo === "sel") control = <select id={id} value={v} onChange={e => guardar(k, e.target.value)}>{Object.entries(o.valores).map(([x, t]) => <option key={x} value={x}>{t}</option>)}</select>;
  else {
    const mill = o.tipo === "millones";
    control = (
      <input key={`${k}-${v}`} id={id} type="number" inputMode="decimal" min={mill ? o.min / 1e6 : o.min} max={mill ? o.max / 1e6 : o.max} step={mill ? o.paso / 1e6 : 1}
        defaultValue={mill ? v / 1e6 : v}
        onBlur={e => {
          const n = opcionValida(k, mill ? (+e.target.value.replace(",", ".") || 0) * 1e6 : +e.target.value || 0);
          e.target.value = mill ? n / 1e6 : n;
          if (n !== v) guardar(k, n);
        }} />
    );
  }
  return <div className="row pl opcion"><label htmlFor={id} className="sub">{o.label}</label>{control}</div>;
}

// Opciones de la liga para el admin (antes de jugar, todas; en marcha, las que se pueden cambiar).
export function OpcionesLiga({ j }) {
  const run = useAccion();
  const activa = j.configRaw?.estado === "activa";
  const actual = activa ? j.config : { ...CONFIG_INICIAL, ...(j.configRaw?.opciones || {}) };
  const guardar = (k, v) => run(
    () => setDoc(doc(db, "ligas", j.codigo, "juego", "config"), activa ? { [k]: v, cambiadaPor: j.me } : { opciones: { [k]: v }, cambiadaPor: j.me }, { merge: true }),
    "Opción guardada"
  );
  const premios = Array.from({ length: 5 }, (_, i) => Math.max(actual.premioMin, actual.premio1 - i * actual.premioPaso));
  return (
    <Card title="Opciones de la liga">
      {!activa && <p className="note" style={{ marginTop: 0 }}>Elige las reglas a tu gusto: se aplican al pulsar «Jugar». Con la liga en marcha solo se podrán cambiar por votación.</p>}
      {GRUPOS.map(([titulo, claves]) => {
        const ks = activa ? claves.filter(k => EN_JUEGO.includes(k)) : claves;
        if (!ks.length) return null;
        return (
          <div key={titulo} className="op-grupo">
            <h3>{titulo}</h3>
            {ks.map(k => <Opcion key={k} k={k} v={actual[k]} guardar={guardar} />)}
            {titulo === "Premios" && <p className="note">Por puesto: {premios.map(M).join(" · ")}… M (mínimo {M(actual.premioMin)} M) + {M(actual.premioIdeal)} M por titular en el once ideal.</p>}
          </div>
        );
      })}
      <Puntuacion actual={actual} guardar={v => guardar("puntuacion", v)} />
      <p className="note">{activa ? "Los cambios se aplican desde ya. El resto de reglas solo se cambian por votación." : "Se aplican al pulsar «Jugar»."}</p>
    </Card>
  );
}

// Sistema de puntuación por grupos, como una operación: cada grupo vale un % del total y dentro
// cada fuente un % del grupo. Los grupos tienen que sumar 100 y cada grupo por dentro también.
const igualar = claves => {
  const n = claves.length, base = Math.floor(100 / n);
  return Object.fromEntries(claves.map((k, i) => [k, base + (i < 100 - base * n ? 1 : 0)]));
};
const copia = e => e.grupos.map(g => ({ peso: g.peso, fuentes: { ...g.fuentes } }));

// Editor de la fórmula de puntos: grupos de fuentes con su peso.
function Puntuacion({ actual, guardar }) {
  const inicial = () => copia(pesosDe(actual));
  const [grupos, setGrupos] = useState(inicial);
  const cambiar = (i, g) => setGrupos(grupos.map((x, k) => (k === i ? g : x)));
  const total = grupos.reduce((a, g) => a + (+g.peso || 0), 0);
  const sumaDentro = g => Object.values(g.fuentes).reduce((a, b) => a + (+b || 0), 0);
  const valido = total === 100 && grupos.length > 0 && grupos.every(g => Object.keys(g.fuentes).length && sumaDentro(g) === 100);
  const cambiado = JSON.stringify(grupos) !== JSON.stringify(inicial());
  const esquema = { grupos: grupos.filter(g => +g.peso > 0 && Object.keys(g.fuentes).length) };
  const igualA = e => JSON.stringify(copia(e)) === JSON.stringify(grupos);
  return (
    <div className="puntuacion">
      <h3>Sistema de puntuación</h3>
      <div className="chips">
        {PRESETS_PUNTUACION.map(([t, e]) => <button key={t} type="button" className={`chip-f ${igualA(e) ? "on" : ""}`} onClick={() => setGrupos(copia(e))}>{t}</button>)}
      </div>
      {grupos.map((g, i) => {
        const dentro = Object.keys(g.fuentes);
        const toggle = k => {
          const nuevas = dentro.includes(k) ? dentro.filter(x => x !== k) : [...dentro, k];
          cambiar(i, { ...g, fuentes: nuevas.length ? igualar(nuevas) : {} });
        };
        return (
          <div key={i} className="grupo">
            <div className="grupo-cab">
              <b>Grupo {i + 1}</b>
              <span className="pct"><input aria-label={`Peso del grupo ${i + 1}`} type="number" inputMode="numeric" min="0" max="100" value={g.peso} onChange={e => cambiar(i, { ...g, peso: Math.max(0, Math.min(100, Math.round(+e.target.value || 0))) })} /> % del total</span>
              {grupos.length > 1 && <button type="button" className="btn ghost sm" aria-label={`Quitar grupo ${i + 1}`} onClick={() => setGrupos(grupos.filter((_, k) => k !== i))}>✕</button>}
            </div>
            <div className="chips">
              {Object.keys(FUENTES).map(k => <button key={k} type="button" className={`chip-f ${dentro.includes(k) ? "on" : ""}`} aria-pressed={dentro.includes(k)} onClick={() => toggle(k)}>{CORTO[k]}</button>)}
            </div>
            {dentro.length > 1 && (
              <>
                {dentro.map(k => (
                  <div key={k} className="row pl opcion">
                    <label htmlFor={`g${i}-${k}`} className="sub">{FUENTES[k]}</label>
                    <span className="pct"><input id={`g${i}-${k}`} type="number" inputMode="numeric" min="1" max="100" value={g.fuentes[k]} onChange={e => cambiar(i, { ...g, fuentes: { ...g.fuentes, [k]: Math.max(0, Math.min(100, Math.round(+e.target.value || 0))) } })} /> %</span>
                  </div>
                ))}
                <div className={`row pl total ${sumaDentro(g) === 100 ? "ok" : "bad"}`}><span className="sub">Dentro del grupo</span><b>{sumaDentro(g)} %</b></div>
              </>
            )}
            {!dentro.length && <p className="note err">Elige al menos una fuente.</p>}
          </div>
        );
      })}
      {grupos.length < 4 && <div className="btns"><button type="button" className="btn ghost sm" onClick={() => setGrupos([...grupos, { peso: 0, fuentes: { sofascore: 100 } }])}>+ Añadir grupo</button></div>}
      <div className={`row pl total ${total === 100 ? "ok" : "bad"}`}><span>Total de los grupos</span><b>{total} %</b></div>
      {esquema.grupos.length > 0 && <p className="formula">Puntos = {textoPuntuacion(esquema)}</p>}
      {cambiado && <div className="btns"><button className="btn ok" disabled={!valido} onClick={() => guardar({ grupos: esquema.grupos })}>{valido ? "Guardar puntuación" : "Los % tienen que sumar 100"}</button><button className="btn ghost" onClick={() => setGrupos(inicial())}>Deshacer</button></div>}
      <p className="note">Se leen de FutbolFantasy tras cada partido (los cronistas tardan unas horas). Si dentro de un grupo falta una nota, cuentan las que haya; en directo cuenta la nota de SofaScore y los cronistas se suman al acabar; si aún no hay ninguna, valen provisionalmente los puntos de Mister. Cada jugador puntúa en entero, como en Mister. La jornada se cierra cuando han puntuado todos (como mucho 3 días).</p>
    </div>
  );
}
