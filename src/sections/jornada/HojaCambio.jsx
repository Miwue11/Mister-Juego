// Hoja del comodín: cambiar en directo a un titular que no juega por otro de tu plantilla.
import { useState } from "react";
import { Hoja, Jugador } from "../../components/ui.jsx";
import { useAccion } from "../../hooks/useAccion.js";
import { estadoEquipos, yaEmpezado } from "../../../shared/reglas.js";

// Elegir el titular que sale y el que entra, y confirmar el cambio.
export function HojaCambio({ j, al, onClose }) {
  const run = useAccion();
  const [sale, setSale] = useState(null);
  const vp = j.puntosEnVivo;
  const est = estadoEquipos(j.actual?.partidos);
  const libre = id => !yaEmpezado(id, vp, est, al.equipos?.[id] ?? j.porId[id]?.eq);
  const candidatos = sale ? al.plantilla.filter(id => !al.titulares.includes(id) && al.posiciones[id] === al.posiciones[sale] && libre(id)) : [];
  return (
    <Hoja title={sale ? "¿Quién entra?" : "¿Quién sale?"} onClose={onClose}>
      {!sale ? al.titulares.filter(libre).map(id => <Jugador key={id} p={{ ...j.porId[id], id }} onClick={() => setSale(id)} />)
        : candidatos.map(id => <Jugador key={id} p={{ ...j.porId[id], id }} onClick={() => run(() => j.acc.cambioEnDirecto(j.me, j.actual.numero, sale, id, vp, j.config.comodines), "Comodín usado", onClose)} />)}
      {sale && !candidatos.length && <p className="note">No hay nadie de su puesto sin jugar.</p>}
      {!sale && !al.titulares.some(libre) && <p className="note">Todos tus titulares ya han jugado o están jugando.</p>}
    </Hoja>
  );
}
