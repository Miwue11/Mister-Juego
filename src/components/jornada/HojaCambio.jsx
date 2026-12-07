// Hoja del comodín: cambiar a cualquier titular (aunque ya haya jugado) por otro del mismo puesto de tu plantilla.
import { useState } from "react";
import { Hoja, Jugador } from "../ui.jsx";
import { useAccion } from "../../hooks/useAccion.js";

// Elegir el titular que sale y el que entra, y confirmar el cambio.
export function HojaCambio({ j, al, onClose }) {
  const run = useAccion();
  const [sale, setSale] = useState(null);
  const candidatos = sale ? al.plantilla.filter(id => !al.titulares.includes(id) && al.posiciones[id] === al.posiciones[sale]) : [];
  return (
    <Hoja title={sale ? "¿Quién entra?" : "¿Quién sale?"} onClose={onClose}>
      {!sale ? al.titulares.map(id => <Jugador key={id} p={{ ...j.porId[id], id }} onClick={() => setSale(id)} />)
        : candidatos.map(id => <Jugador key={id} p={{ ...j.porId[id], id }} onClick={() => run(() => j.acc.cambioEnDirecto(j.me, j.actual.numero, sale, id, j.config.comodines), "Comodín usado", onClose)} />)}
      {sale && !candidatos.length && <p className="note">No tienes a nadie más de su puesto.</p>}
    </Hoja>
  );
}
