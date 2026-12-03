// Hoja con el equipo de un miembro al tocarlo en la clasificación: en la vista Jornada, su once con los puntos
// de esa jornada; en la General (o si la jornada no ha empezado), su equipo actual.
import { EquipoMiembro } from "../../components/EquipoMiembro.jsx";
import { Hoja } from "../../components/ui.jsx";
import { displayName, formatMoney } from "../../lib/format.js";
import { Detalle } from "../jornada/Clasificacion.jsx";
import { useAbrirJugador } from "../../state/pantallaJugador.js";

// Equipo de un miembro; los jugadores de los rivales abren su cláusula (clausular u ofertar).
export function HojaEquipo({ j, m, r, n, onClose }) {
  const abrir = useAbrirJugador();
  const rival = m !== j.me;
  return (
    <Hoja title={displayName(m)} onClose={onClose}>
      <p className="note">{r ? `Jornada ${n}: ${r.total} puntos` : `Equipo actual · ${formatMoney(j.valorPlantilla(m))}`}</p>
      {r ? <Detalle j={j} r={r} /> : <EquipoMiembro j={j} m={m} onJugador={rival ? p => abrir(p.id) : undefined} />}
    </Hoja>
  );
}
