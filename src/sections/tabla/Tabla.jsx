// Sección «Clasificación» (la de la barra de abajo): General o Jornada, como en Mister. Tocar a un miembro
// abre su equipo; desde la vista Jornada se entra a la sección Jornada con los partidos.
import { useState } from "react";
import { Segmented } from "../../components/Segmented.jsx";
import { useJuego } from "../../state/JuegoProvider.jsx";
import { puntosDe, useJornadaVista } from "../../state/jornadaVista.js";
import { jornadaPorDefecto } from "../../lib/partidos/jornadaPorDefecto.js";
import { HojaEquipo } from "./HojaEquipo.jsx";
import { TablaGeneral } from "./TablaGeneral.jsx";
import { TablaJornada } from "./TablaJornada.jsx";

// Las dos clasificaciones y la hoja del equipo tocado.
export function Tabla({ goTo }) {
  const j0 = useJuego();
  const [vista, setVista] = useState("general");
  const [sel, setSel] = useState(null);
  const [miembro, setMiembro] = useState(null);
  const n = sel ?? jornadaPorDefecto(j0);
  const j = useJornadaVista(j0, n);
  const pts = puntosDe(j), ptsActual = puntosDe(j0);
  const enJornada = vista === "jornada";
  return (
    <>
      <Segmented options={[{ value: "general", label: "General" }, { value: "jornada", label: "Jornada" }]} value={vista} onChange={setVista} />
      {enJornada ? <TablaJornada j0={j0} j={j} n={n} pts={pts} onSel={setSel} onMiembro={setMiembro} goTo={goTo} />
        : <TablaGeneral j={j0} pts={ptsActual} onMiembro={setMiembro} />}
      {miembro && <HojaEquipo j={enJornada ? j : j0} m={miembro} r={enJornada ? pts?.[miembro] : null} n={n} onClose={() => setMiembro(null)} />}
    </>
  );
}
