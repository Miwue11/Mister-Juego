// Borrar la liga para siempre (solo el admin). Hay que escribir el nombre de la liga para confirmar:
// se borra todo (equipos, dinero, fichajes, jornadas) y no se puede deshacer.
import { useState } from "react";
import { borrarLiga } from "../services/ligas.js";
import { useAccion } from "../hooks/useAccion.js";

// Tarjeta para borrar la liga; pide escribir su nombre antes de dejar borrar.
export function BorrarLiga({ j }) {
  const run = useAccion();
  const [abierto, setAbierto] = useState(false);
  const [texto, setTexto] = useState("");
  const nombre = j.liga?.nombre || j.codigo;
  const ok = texto.trim().toLowerCase() === nombre.trim().toLowerCase();
  const borrar = () => run(async () => { await borrarLiga(j.codigo, j.me); j.irAPortada(null); }, "Liga borrada");
  return (
    <div className="card zona-peligro">
      <h2>Borrar liga</h2>
      <p className="note">Se borra para siempre para todos: equipos, dinero, fichajes y jornadas. No se puede deshacer.</p>
      {!abierto
        ? <div className="btns"><button className="btn bad" onClick={() => setAbierto(true)}>Borrar liga para siempre</button></div>
        : <>
            <label className="campo-txt">
              <span className="note">Escribe <b>{nombre}</b> para confirmar</span>
              <input value={texto} onChange={e => setTexto(e.target.value)} autoComplete="off" autoCapitalize="off" spellCheck="false" />
            </label>
            <div className="btns">
              <button className="btn bad" disabled={!ok} onClick={borrar}>Borrar para siempre</button>
              <button className="btn ghost" onClick={() => { setAbierto(false); setTexto(""); }}>Cancelar</button>
            </div>
          </>}
    </div>
  );
}
