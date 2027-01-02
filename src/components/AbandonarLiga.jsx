// Abandonar la liga para siempre: tus jugadores vuelven al mercado y pierdes tu equipo y tu dinero.
// Pide confirmar dos veces porque no se puede deshacer.
import { useState } from "react";
import { abandonarLiga } from "../services/ligas.js";
import { useAccion } from "../hooks/useAccion.js";
import { BotonUnaVez } from "./BotonUnaVez.jsx";

// Tarjeta con el botón de abandonar y su confirmación.
export function AbandonarLiga({ j }) {
  const run = useAccion();
  const [paso, setPaso] = useState(0);
  const n = j.plantillaDe(j.me).filter(p => !p.cedidoPor).length;
  const abandonar = () => run(async () => { await abandonarLiga(j.codigo, j.me); j.irAPortada(null); }, "Has abandonado la liga");
  return (
    <div className="card zona-peligro">
      <h2>Abandonar la liga</h2>
      <p className="note">Dejas la liga para siempre: {n ? `tus ${n} jugadores vuelven al mercado` : "tu equipo desaparece"} y pierdes tu dinero y tus puntos. Para volver tendrías que unirte de nuevo y empezar de cero.</p>
      <div className="btns">
        {paso === 0 && <button className="btn bad" onClick={() => setPaso(1)}>Abandonar la liga</button>}
        {paso === 1 && <>
          <BotonUnaVez className="btn bad" onClick={abandonar}>Sí, abandonarla</BotonUnaVez>
          <button className="btn ghost" onClick={() => setPaso(0)}>Cancelar</button>
        </>}
      </div>
    </div>
  );
}
