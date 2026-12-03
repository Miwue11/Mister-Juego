// Hoja con el equipo de un miembro al tocarlo en la clasificación: en la vista Jornada, su once con los puntos
// de esa jornada; en la General (o si la jornada no ha empezado), su equipo actual.
import { Segmented } from "../../components/Segmented.jsx";
import { useState } from "react";
import { EquipoMiembro } from "../../components/EquipoMiembro.jsx";
import { Hoja } from "../../components/ui.jsx";
import { displayName, formatMoney } from "../../lib/format.js";
import { Detalle } from "../jornada/Clasificacion.jsx";
import { useAbrirJugador } from "../../state/pantallaJugador.js";

// Equipo de un miembro, como en Mister con dos pestañas: Puntos (su once de la jornada con los puntos)
// y Equipo (toda su plantilla). Los jugadores de los rivales abren su pantalla para clausular u ofertar.
export function HojaEquipo({ j, m, r, n, onClose }) {
  const abrir = useAbrirJugador();
  const rival = m !== j.me;
  const [vista, setVista] = useState(r ? "puntos" : "equipo");
  return (
    <Hoja title={displayName(m)} onClose={onClose}>
      {r && <Segmented options={[{ value: "puntos", label: `Puntos J${n}` }, { value: "equipo", label: "Equipo" }]} value={vista} onChange={setVista} />}
      {vista === "puntos" && r ? <><p className="vacio-corto">{r.total} puntos en la jornada {n}</p><Detalle j={j} r={r} /></>
        : <><p className="vacio-corto">{formatMoney(j.valorPlantilla(m))} de valor</p><EquipoMiembro j={j} m={m} onJugador={rival ? p => abrir(p.id) : undefined} /></>}
    </Hoja>
  );
}
