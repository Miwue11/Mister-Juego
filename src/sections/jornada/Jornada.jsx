// Sección «Jornada» (se entra desde Clasificación › Jornada y desde el inicio): tira de jornadas arriba y,
// debajo, los Partidos o la Clasificación detallada (once de cada uno y comodín) de la elegida.
import { useState } from "react";
import { Segmented } from "../../components/Segmented.jsx";
import { useJuego } from "../../state/JuegoProvider.jsx";
import { puntosDe, useJornadaVista } from "../../state/jornadaVista.js";
import { Partidos } from "./Partidos.jsx";
import { TiraJornadas } from "../../components/jornada/TiraJornadas.jsx";
import { esAdelantada } from "../../lib/partidos/partidos.js";
import { bloqueJornada, primerPartido } from "../../../shared/reglas.js";
import { Clasificacion } from "./Clasificacion.jsx";
import { jornadaPorDefecto } from "../../lib/partidos/jornadaPorDefecto.js";

export const usePuntos = puntosDe;

// Tira de jornadas, volver a la clasificación y las dos pestañas de la elegida (params.n: jornada al entrar).
export function Jornada({ goTo, params = {} }) {
  const j0 = useJuego();
  const [vista, setVista] = useState("partidos");
  const [sel, setSel] = useState(params.n ?? null);
  const n = sel ?? jornadaPorDefecto(j0);
  const j = useJornadaVista(j0, n);
  const pts = usePuntos(j);
  return (
    <>
      <button className="jornada-volver" onClick={() => goTo("tabla")}>← Clasificación</button>
      <TiraJornadas cal={j0.calendario?.jornadas} sel={n} onSel={setSel} actual={j0.actual?.numero} />
      <Segmented options={[{ value: "partidos", label: "Partidos" }, { value: "jornada", label: "Puntos de cada uno" }]} value={vista} onChange={setVista} />
      {vista === "jornada" ? <Clasificacion j={j} pts={pts} /> : <Partidos key={n} j={j} pts={pts} />}
    </>
  );
}
