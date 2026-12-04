// Opciones de la liga y sistema de puntuación (las elige el admin).
import { doc, setDoc } from "firebase/firestore";
import { db } from "../../config/firebase.js";
import { Card } from "../Card.jsx";
import { useAccion } from "../../hooks/useAccion.js";
import { CONFIG_INICIAL, OPCIONES, opcionValida } from "../../../shared/reglas.js";
import { Puntuacion } from "./Puntuacion.jsx";

// Opciones de la liga (solo admin). En la sala de espera se eligen todas las reglas para el arranque;
// con la liga en marcha solo se tocan las que no mueven dinero de nadie.
const GRUPOS = [
  ["Dinero", ["saldoInicial", "pujaExtraPct", "salarios", "salarioPct", "ventaInmediata", "ventaPct"]],
  ["Mercado", ["tamMercado", "cierreHora", "ofertaMaquina", "maxPlantilla", "ofertaHoras"]],
  ["Cláusulas", ["clausulaPct", "blindajeHoras", "clausulasEnJornada"]],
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
      {!activa && <p className="note" style={{ marginTop: 0 }}>Con la liga en marcha, las reglas solo cambian por votación.</p>}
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
      <p className="note">{activa ? "El resto de reglas, por votación." : "Se aplican al pulsar «Jugar»."}</p>
    </Card>
  );
}
