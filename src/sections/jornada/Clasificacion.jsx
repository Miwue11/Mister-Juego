// Pestaña «Clasificación» de una jornada: puntos de cada miembro y el detalle de su once, con la
// fuente de cada nota (cronistas, SofaScore o Mister).
import { useState } from "react";
import { Card, Empty } from "../../components/Card.jsx";
import { Jugador, Pts } from "../../components/ui.jsx";
import { displayName, formatMillions, formatWhen } from "../../lib/format.js";
import { memberStyle } from "../../lib/members.js";
import { PuntosJugador } from "./PuntosJugador.jsx";
import { primerPartido, premiosJornada } from "../../../shared/reglas.js";
import { esAdelantada } from "./partidos-utils.js";
import { icsJornada } from "./ics.js";
import { HojaCambio } from "./HojaCambio.jsx";

// Clasificación de la jornada elegida.
export function Clasificacion({ j, pts }) {
  const [abierto, setAbierto] = useState(null);
  const [cambio, setCambio] = useState(false);
  const n = j.actual?.numero;
  if (!n) return <Empty>Sin jornada.</Empty>;
  if (n < (j.configRaw?.desdeJornada || 0)) return <Empty>El juego puntúa desde la jornada {j.configRaw.desdeJornada}.</Empty>;
  const inicio = primerPartido(j.actual.partidos || []);
  if (!pts) return (
    <>
      <Empty>Empieza {formatWhen(inicio)}. {esAdelantada(j.actual.partidos) ? `Empieza con partidos adelantados: el once que tengas al empezar el primero queda fijo para toda la jornada ${j.actual.numero}, también para los partidos que se juegan después.` : "Las alineaciones se fijan con el primer partido."}</Empty>
      {Number.isFinite(inicio) && <div className="btns center"><a className="btn ghost" href={icsJornada(n, inicio, j.liga?.nombre)} download={`jornada-${n}.ics`}>📅 Añadir al calendario</a></div>}
    </>
  );
  const jj = j.jornadaJuego;
  const premios = jj.cerrada && jj.premios ? jj.premios : premiosJornada(Object.fromEntries(Object.entries(pts).map(([m, r]) => [m, r.total])), Object.fromEntries(Object.entries(pts).map(([m, r]) => [m, r.ideal])), Object.fromEntries(Object.entries(pts).map(([m, r]) => [m, r.al.valor || 0])), j.config);
  const orden = Object.keys(pts).sort((a, b) => (premios[a]?.puesto || 9) - (premios[b]?.puesto || 9));
  const puedeCambiar = j.me && pts[j.me] && !jj.cerrada && !pts[j.me].cero && (j.miEquipo?.saldo || 0) >= 0 && (j.miEquipo?.cambiosUsados || 0) < j.config.comodines;
  return (
    <>
      <Card>
        {orden.map(m => (
          <div key={m}>
            <button type="button" className={`rank jrow ${m === j.me ? "me" : ""}`} style={memberStyle(m)} onClick={() => setAbierto(abierto === m ? null : m)}>
              <span className="t-rank">{premios[m]?.puesto}</span>
              <span className="nm">{displayName(m)}{pts[m].cero && m === j.me && <span className="tag"> Saldo negativo</span>}</span>
              <span className="sub">{jj.cerrada ? "" : "≈ "}{formatMillions(premios[m]?.total)}</span>
              <span className="big">{pts[m].total}</span>
            </button>
            {abierto === m && <Detalle j={j} r={pts[m]} />}
          </div>
        ))}
      </Card>
      {puedeCambiar && <div className="btns"><button className="btn ghost" onClick={() => setCambio(true)}>Usar comodín (1 por temporada)</button></div>}
      {cambio && <HojaCambio j={j} al={pts[j.me].al} onClose={() => setCambio(false)} />}
    </>
  );
}

export const SIGLA = { mister: "Mis", marca: "MAR", as: "AS", md: "MD", sofascore: "SOF" };

// De dónde salen los puntos de este jugador en la mezcla de la liga.
export function Fuentes({ f, prov }) {
  const e = Object.entries(f);
  if (!e.length) return <small className="fuentes">esperando notas</small>;
  return <small className="fuentes">{e.map(([k, v]) => `${SIGLA[k]} ${String(v).replace(".", ",")}`).join(" · ")}{prov ? " · faltan" : ""}</small>;
}

// Once de un miembro en la jornada con los puntos de cada jugador.
export function Detalle({ j, r }) {
  const [ver, setVer] = useState(null);
  return (
    <div className="stack" style={{ padding: "0 0 10px 32px" }}>
      {ver && <PuntosJugador j={j} id={ver} onClose={() => setVer(null)} />}
      {r.detalle.map(d => {
        const p = { ...j.porId[d.quien], id: d.quien };
        const vp = j.puntosEnVivo[d.quien];
        return <Jugador key={d.id} p={p} onClick={() => setVer(d.quien)}
          sub={<>{d.cap && <span className="cap">C</span>}{d.quien !== d.id && <span className="tag v">Entra por {j.porId[d.id]?.n}</span>}{vp?.empezado && !vp?.acabado && <span className="tag a">En juego</span>}</>}
          right={<span className="pts-mezcla"><Pts v={vp?.empezado || d.pts ? d.pts : null} className="big" />{vp?.fuentes && <Fuentes f={vp.fuentes} prov={vp.provisional} />}</span>} />;
      })}
      {!r.detalle.length && <p className="note">Sin titulares</p>}
    </div>
  );
}
