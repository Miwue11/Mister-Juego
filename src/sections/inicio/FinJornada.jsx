// Tarjeta de inicio del fin de una jornada: ganador, premios, el farolillo rojo y, debajo, la crónica.
import { formatMoney, displayName } from "../../lib/format.js";
import { Icono } from "../../components/Iconos.jsx";
import { hace } from "./actividad.js";
import { Avatar } from "../../components/Avatar.jsx";
import { Cronica } from "../../components/jornada/Cronica.jsx";
import { cronicaDeEvento } from "../../lib/cronica/deEvento.js";

// «Fin de la jornada 14»: los puestos con el premio de cada uno y sus puntos.
export function FinJornada({ e, j, goTo }) {
  const mejor = e.mejor ? { ...j.porId[e.mejor.id], id: e.mejor.id } : null;
  const cronica = cronicaDeEvento(j, e);
  return (
    <>
      <section className="act-card">
        <header><span>Fin de la <b>jornada {e.numero}</b></span><time>{hace(e.ts)}</time></header>
        {e.ranking.map(r => (
          <button key={r.m} className={`act-fila act-rank ${r.m === j.me ? "mio" : ""}`} onClick={() => goTo("tabla")}>
            <span className="act-puesto">{r.puesto}</span>
            <Avatar m={r.m} />
            <span className="act-info"><b className="act-nombre">{displayName(r.m)}</b><span className="act-premio">+{formatMoney(r.premio)}{r.ideal ? <small> ({r.ideal} en el once ideal)</small> : null}</span></span>
            <span className="act-pts"><b>{r.pts}</b> <small>PTS</small></span>
          </button>
        ))}
        {(mejor || e.ultimo) && (
          <div className="act-extra">
            {mejor && <span><Icono n="estrella" /> <b>{mejor.n || "—"}</b> {e.mejor.pts} pts <span className="sub">({displayName(e.mejor.m)})</span></span>}
            {e.ultimo && <span><Icono n="bajada" /> Farolillo rojo: <b>{displayName(e.ultimo)}</b></span>}
          </div>
        )}
      </section>
      {cronica && <Cronica j={j} c={cronica} />}
    </>
  );
}
