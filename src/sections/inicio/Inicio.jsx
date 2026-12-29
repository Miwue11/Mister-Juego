// Sección «Inicio», como la portada de Mister: la jornada que se juega, tu marcador y debajo la actividad de la liga
// (novedades del mercado, fichajes, cláusulas, jornadas…), agrupada en tarjetas de la más nueva a la más vieja.
// Bajo el marcador, lo que te toca hacer; al final, instalar la app y activar avisos.
import { OnceIdeal } from "./OnceIdeal.jsx";
import { useMemo, useState } from "react";
import { Empty } from "../../components/Card.jsx";
import { useEventosLiga } from "../../hooks/useEventosLiga.js";
import { useJuego } from "../../state/JuegoProvider.jsx";
import { agrupar, soloUltimoCierre } from "./actividad.js";
import { Marcador } from "./Marcador.jsx";
import { Campeon } from "./Campeon.jsx";
import { AvisoDatos } from "./AvisoDatos.jsx";
import { PrimerosPasos } from "../../components/liga/PrimerosPasos.jsx";
import { ProximaJornada } from "./ProximaJornada.jsx";
import { NovedadesMercado } from "./NovedadesMercado.jsx";
import { Grupo } from "./Grupo.jsx";
import { Pendiente } from "./Pendiente.jsx";

// Sección «Inicio».
export function Inicio({ goTo }) {
  const j = useJuego();
  const [cuantos, setCuantos] = useState(10);
  const { eventos, cargando, hayMas } = useEventosLiga(j.codigo, cuantos > 10);
  const grupos = useMemo(() => agrupar(soloUltimoCierre(eventos.filter(e => e.publico && e.tipo !== "aviso"))), [eventos]);
  return (
    <div className="act">
      <AvisoDatos j={j} />
      <Campeon j={j} goTo={goTo} />
      <Marcador j={j} goTo={goTo} />
      <Pendiente j={j} goTo={goTo} />
      <ProximaJornada j={j} />
      <OnceIdeal j={j} />
      <h2 className="act-titulo">Actividad</h2>
      <div className="act-lista">
        <NovedadesMercado j={j} goTo={goTo} />
        {grupos.slice(0, cuantos).map(gr => <Grupo key={gr.items[0].id} gr={gr} j={j} goTo={goTo} />)}
      </div>
      {!cargando && !grupos.length && <Empty>Aún no ha pasado nada en la liga.</Empty>}
      {(grupos.length > cuantos || hayMas) && <button className="act-mas-grande" onClick={() => setCuantos(c => c + 10)}>Ver más actividad</button>}
      <div className="act-pie"><PrimerosPasos j={j} /></div>
    </div>
  );
}
