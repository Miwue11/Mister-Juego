// Sección «Inicio», como la portada de Mister: la jornada que se juega, tu marcador y debajo la actividad de la liga
// (novedades del mercado, fichajes, cláusulas, jornadas…), agrupada en tarjetas de la más nueva a la más vieja.
import { OnceIdeal } from "./OnceIdeal.jsx";
import { useMemo, useState } from "react";
import { Empty } from "../../components/Card.jsx";
import { useColeccion } from "../../hooks/useColeccion.js";
import { useJuego } from "../../state/JuegoProvider.jsx";
import { agrupar } from "./actividad.js";
import { Marcador } from "./Marcador.jsx";
import { AvisoDatos } from "./AvisoDatos.jsx";
import { PrimerosPasos } from "../../components/liga/PrimerosPasos.jsx";
import { ProximaJornada } from "./ProximaJornada.jsx";
import { NovedadesMercado } from "./NovedadesMercado.jsx";
import { Grupo } from "./Grupo.jsx";

// Sección «Inicio».
export function Inicio({ goTo }) {
  const j = useJuego();
  const [cuantos, setCuantos] = useState(10);
  const eventos = useColeccion(`ligas/${j.codigo}/juegoEventos`, { order: { field: "ts", dir: "desc" }, max: 150 });
  const grupos = useMemo(() => agrupar(eventos.filter(e => e.publico && e.tipo !== "aviso")), [eventos]);
  return (
    <div className="act">
      <PrimerosPasos j={j} />
      <AvisoDatos j={j} />
      <Marcador j={j} goTo={goTo} />
      <ProximaJornada j={j} goTo={goTo} />
      <OnceIdeal j={j} />
      <h2 className="act-titulo">Actividad</h2>
      <div className="act-lista">
        <NovedadesMercado j={j} goTo={goTo} />
        {grupos.slice(0, cuantos).map(gr => <Grupo key={gr.items[0].id} gr={gr} j={j} goTo={goTo} />)}
      </div>
      {!grupos.length && <Empty>Aún no ha pasado nada en la liga.</Empty>}
      {grupos.length > cuantos && <button className="act-mas-grande" onClick={() => setCuantos(c => c + 10)}>Ver más actividad</button>}
    </div>
  );
}
