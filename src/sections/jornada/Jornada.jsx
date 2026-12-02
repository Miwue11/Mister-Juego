// Sección «Jornada» (se entra desde Clasificación › Jornada y desde el inicio): tira de jornadas arriba y,
// debajo, los Partidos o la Clasificación detallada (once de cada uno y comodín) de la elegida.
import { useState } from "react";
import { Segmented } from "../../components/Segmented.jsx";
import { useJuego } from "../../state/JuegoProvider.jsx";
import { puntosDe, useJornadaVista } from "../../state/jornadaVista.js";
import { Partidos } from "./Partidos.jsx";
import { TiraJornadas } from "./TiraJornadas.jsx";
import { enDirecto, esAdelantada } from "./partidos-utils.js";
import { bloqueJornada, primerPartido } from "../../../shared/reglas.js";
import { Clasificacion } from "./Clasificacion.jsx";

export const usePuntos = puntosDe;

// Jornada «en vigor» al entrar: la que tiene partidos en directo; si no, la que empieza antes de las que
// están por jugar (adelantadas incluidas); si no, la que da Mister.
export function jornadaPorDefecto(j0) {
  const cand = [j0.actual, ...(j0.enCurso || [])].filter(x => x?.numero);
  const ahora = Date.now();
  const vivo = cand.find(x => (x.partidos || []).some(enDirecto));
  if (vivo) return vivo.numero;
  const prox = cand.map(x => ({ n: x.numero, t: Math.min(...(x.partidos || []).map(p => p.ts).filter(t => t > ahora)) })).filter(x => Number.isFinite(x.t)).sort((a, b) => a.t - b.t)[0];
  return prox?.n ?? j0.actual?.numero;
}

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
