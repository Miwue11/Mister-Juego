// Sección «Votos»: propuestas para cambiar las reglas de la liga y sus votaciones.
import { useEffect, useState } from "react";
import { Card, Empty } from "../../components/Card.jsx";
import { useAccion } from "../../hooks/useAccion.js";
import { watchCollection } from "../../services/store.js";
import { useJuego } from "../../state/JuegoProvider.jsx";
import { OPCIONES } from "../../../shared/reglas.js";
import { Propuesta } from "./Propuesta.jsx";
import { valorTxt } from "./valorTxt.js";

// Lista de propuestas abiertas y cerradas, y el formulario para proponer.
export function Votos() {
  const j = useJuego();
  const [rows, setRows] = useState([]);
  useEffect(() => watchCollection(`ligas/${j.codigo}/juegoPropuestas`, setRows, () => setRows([])), [j.codigo]);
  const abiertas = rows.filter(r => r.estado === "abierta").sort((a, b) => a.plazo - b.plazo);
  const cerradas = rows.filter(r => r.estado !== "abierta").sort((a, b) => (b.resuelta || 0) - (a.resuelta || 0)).slice(0, 15);
  return (
    <>
      {j.me && <Nueva j={j} />}
      {abiertas.map(p => <Propuesta key={p.id} p={p} j={j} />)}
      {!abiertas.length && <Empty>No hay votaciones abiertas.</Empty>}
      {cerradas.length > 0 && (
        <Card title="Resueltas">
          {cerradas.map(p => (
            <div key={p.id} className="pl">
              <div className="row"><b>{p.titulo}</b><span className={`tag ${p.estado === "aprobada" ? "v" : ""}`}>{p.estado === "aprobada" ? (p.paraArbitro ? "Aprobada, al árbitro" : "Aprobada") : "Rechazada"}</span></div>
              {p.cambio && <div className="sub">{OPCIONES[p.cambio.clave]?.label}: {valorTxt(p.cambio.clave, p.cambio.valor)}</div>}
            </div>
          ))}
        </Card>
      )}
    </>
  );
}

// Formulario para proponer cambiar una regla de la liga.
function Nueva({ j }) {
  const run = useAccion();
  const [open, setOpen] = useState(false);
  const [titulo, setTitulo] = useState("");
  const [texto, setTexto] = useState("");
  const [clave, setClave] = useState("");
  const [valor, setValor] = useState("");
  const op = OPCIONES[clave];
  if (!open) return <div className="btns"><button className="btn ok" onClick={() => setOpen(true)}>Nueva propuesta</button></div>;
  const cambio = op ? { clave, valor: op.tipo === "bool" ? valor === "si" : op.tipo === "sel" ? (valor in op.valores ? valor : Object.keys(op.valores)[0]) : Math.max(op.min, Math.min(op.max, +valor || 0)) } : null;
  const reset = () => { setOpen(false); setTitulo(""); setTexto(""); setClave(""); setValor(""); };
  return (
    <Card title="Nueva propuesta">
      <label htmlFor="pt">Título</label>
      <input id="pt" value={titulo} onChange={e => setTitulo(e.target.value)} maxLength={80} />
      <label htmlFor="px">Detalle</label>
      <input id="px" value={texto} onChange={e => setTexto(e.target.value)} maxLength={300} />
      <label htmlFor="pc">Cambia una regla</label>
      <select id="pc" value={clave} onChange={e => { setClave(e.target.value); setValor(OPCIONES[e.target.value]?.tipo === "bool" ? (j.configRaw?.[e.target.value] ? "no" : "si") : String(j.configRaw?.[e.target.value] ?? "")); }}>
        <option value="">Ninguna (la aplica el árbitro)</option>
        {Object.entries(OPCIONES).map(([k, o]) => <option key={k} value={k}>{o.label}</option>)}
      </select>
      {op && (op.tipo === "bool"
        ? <select aria-label="Valor" value={valor} onChange={e => setValor(e.target.value)} style={{ marginTop: 8 }}><option value="si">Sí</option><option value="no">No</option></select>
        : op.tipo === "sel"
        ? <select aria-label="Valor" value={valor} onChange={e => setValor(e.target.value)} style={{ marginTop: 8 }}>{Object.entries(op.valores).map(([x, t]) => <option key={x} value={x}>{t}</option>)}</select>
        : <input aria-label="Valor" inputMode="numeric" value={valor} onChange={e => setValor(e.target.value)} style={{ marginTop: 8 }} />)}
      <div className="btns">
        <button className="btn ok" onClick={() => run(() => j.acc.proponer(j.me, { titulo, texto, cambio }, j.config.votoHoras), "Propuesta abierta", reset)}>Proponer</button>
        <button className="btn ghost" onClick={reset}>Cancelar</button>
      </div>
    </Card>
  );
}
