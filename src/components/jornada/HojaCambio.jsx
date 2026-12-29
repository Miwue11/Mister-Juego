// Hoja del comodín: cambiar a cualquier titular (aunque ya haya jugado) por otro del mismo puesto de tu plantilla.
import { useState } from "react";
import { Hoja, Jugador } from "../ui.jsx";
import { useAccion } from "../../hooks/useAccion.js";

// Elegir el titular que sale y el que entra, y confirmar el cambio.
export function HojaCambio({ j, al, onClose }) {
  const run = useAccion();
  const [sale, setSale] = useState(null);
  const [entra, setEntra] = useState(null);
  const candidatos = sale ? al.plantilla.filter(id => !al.titulares.includes(id) && al.posiciones[id] === al.posiciones[sale]) : [];
  return (
    <Hoja title={entra ? "¿Usar el comodín?" : sale ? "¿Quién entra?" : "¿Quién sale?"} onClose={onClose}>
      {!sale ? al.titulares.map(id => <Jugador key={id} p={{ ...j.porId[id], id }} onClick={() => setSale(id)} />)
        : !entra ? candidatos.map(id => <Jugador key={id} p={{ ...j.porId[id], id }} onClick={() => setEntra(id)} />)
        : <>
          <h3 className="cambio-h">Sale</h3>
          <Jugador p={{ ...j.porId[sale], id: sale }} />
          <h3 className="cambio-h">Entra</h3>
          <Jugador p={{ ...j.porId[entra], id: entra }} />
          <div className="btns">
            <button type="button" className="btn ghost" onClick={() => setEntra(null)}>Volver</button>
            <button type="button" className="btn confirma" onClick={() => run(() => j.acc.cambioEnDirecto(j.me, j.actual.numero, sale, entra, j.config.comodines), "Comodín usado", onClose)}>Confirmar cambio</button>
          </div>
        </>}
      {sale && !candidatos.length && <p className="note">No tienes a nadie más de su puesto.</p>}
    </Hoja>
  );
}
