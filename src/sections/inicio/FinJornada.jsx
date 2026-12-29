// Tarjeta de inicio del fin de una jornada: ganador, premios, el farolillo rojo y una línea que abre la crónica.
import { VerJugador } from "../../components/VerJugador.jsx";
import { VerEquipo } from "../../components/VerEquipo.jsx";
import { formatMoney, displayName } from "../../lib/format.js";
import { Icono } from "../../components/Iconos.jsx";
import { hace } from "./actividad.js";
import { Avatar } from "../../components/Avatar.jsx";
import { CronicaBreve } from "../../components/jornada/CronicaBreve.jsx";
import { cronicaDeEvento } from "../../lib/cronica/deEvento.js";

// «Fin de la jornada 14»: los puestos con el premio de cada uno y sus puntos.
export function FinJornada({ e, j, goTo }) {
  const mejor = e.mejor ? { ...j.porId[e.mejor.id], id: e.mejor.id } : null;
  const cronica = cronicaDeEvento(j, e);
  return (
    <section className="act-card">
      <header><span>Fin de la <button type="button" className="ver-jornada" onClick={() => goTo("jornada", { n: e.numero })}>jornada {e.numero} →</button></span><time>{hace(e.ts)}</time></header>
      {e.ranking.map(r => (
        <VerEquipo key={r.m} m={r.m} n={e.numero} className={`act-fila act-rank ${r.m === j.me ? "mio" : ""}`}>
          <span className="act-puesto">{r.puesto}</span>
          <Avatar m={r.m} />
          <span className="act-info"><b className="act-nombre">{displayName(r.m)}</b><span className="act-premio">+{formatMoney(r.premio)}{r.ideal ? <small> ({r.ideal} en el once ideal)</small> : null}</span></span>
          <span className="act-pts"><b>{r.pts}</b> <small>PTS</small></span>
        </VerEquipo>
      ))}
      {(mejor || e.ultimo) && (
        <div className="act-extra">
          {mejor && <span><Icono n="estrella" /> <VerJugador id={mejor.id}><b>{mejor.n || "—"}</b></VerJugador> {e.mejor.pts} pts <VerEquipo m={e.mejor.m} n={e.numero}><span className="sub">({displayName(e.mejor.m)})</span></VerEquipo></span>}
          {e.ultimo && <span><Icono n="bajada" /> Farolillo rojo: <VerEquipo m={e.ultimo} n={e.numero}><b>{displayName(e.ultimo)}</b></VerEquipo></span>}
        </div>
      )}
      {cronica && <CronicaBreve j={j} c={cronica} />}
    </section>
  );
}
