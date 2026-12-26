// Pestaña «Puntos de cada uno» de una jornada: el total de cada miembro en su placa y, al tocarlo, su once
// con los puntos de cada jugador.
import { Icono } from "../../components/Iconos.jsx";
import { useState } from "react";
import { Card, Empty } from "../../components/Card.jsx";
import { displayName, formatMillions, formatWhen } from "../../lib/format.js";
import { memberStyle } from "../../lib/members.js";
import { Detalle } from "../../components/jornada/Detalle.jsx";
import { primerPartido, premiosJornada } from "../../../shared/reglas.js";
import { esAdelantada } from "../../lib/partidos/partidos.js";
import { notasProvisionales } from "../../lib/partidos/notasProvisionales.js";
import { icsJornada } from "../../lib/partidos/ics.js";
import { ComodinUsado } from "../../components/jornada/ComodinUsado.jsx";
import { HojaCambio } from "../../components/jornada/HojaCambio.jsx";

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
      <Empty>Empieza {formatWhen(inicio)}. {esAdelantada(j.actual.partidos) ? "Con adelantados: tu once queda fijo desde el primero." : "Tu once se fija con el primer partido."}</Empty>
      {Number.isFinite(inicio) && <div className="btns center"><a className="btn ghost" href={icsJornada(n, inicio, j.liga?.nombre)} download={`jornada-${n}.ics`}><Icono n="calendario" /> Añadir al calendario</a></div>}
    </>
  );
  const jj = j.jornadaJuego;
  const deCada = campo => Object.fromEntries(Object.entries(pts).map(([m, r]) => [m, campo(r)]));
  const premios = jj.cerrada && jj.premios ? jj.premios
    : premiosJornada(deCada(r => r.total), deCada(r => r.ideal), deCada(r => r.al.valor || 0), j.config, deCada(r => !!r.cero));
  const orden = Object.keys(pts).sort((a, b) => (premios[a]?.puesto || 9) - (premios[b]?.puesto || 9));
  const gastado = j.me && pts[j.me] && !jj.cerrada && j.config.comodines > 0 && (j.miEquipo?.cambiosUsados || 0) >= j.config.comodines;
  const puedeCambiar = j.me && pts[j.me] && !jj.cerrada && !pts[j.me].cero && (j.miEquipo?.saldo || 0) >= 0 && (j.miEquipo?.cambiosUsados || 0) < j.config.comodines;
  return (
    <>
      <Card>
        {notasProvisionales(j, pts) && <p className="note">Notas provisionales</p>}
        {orden.map(m => (
          <div key={m}>
            <button type="button" className={`rank jrow ${m === j.me ? "me" : ""}`} style={memberStyle(m)} onClick={() => setAbierto(abierto === m ? null : m)}>
              <span className="t-rank">{premios[m]?.puesto}</span>
              <span className="nm"><span className="nom-m">{displayName(m)}</span>{pts[m].cero && m === j.me && <span className="tag">Saldo negativo</span>}</span>
              <span className="sub">{jj.cerrada ? "" : "≈ "}{formatMillions(premios[m]?.total)}</span>
              <b className="placa-pts">{pts[m].total}</b>
            </button>
            {abierto === m && <Detalle j={j} r={pts[m]} />}
          </div>
        ))}
      </Card>
      {puedeCambiar && <div className="btns"><button className="btn ghost" onClick={() => setCambio(true)}>Usar comodín (1 por temporada)</button></div>}
      {gastado && <div className="btns"><ComodinUsado j={j} /></div>}
      {cambio && <HojaCambio j={j} al={pts[j.me].al} onClose={() => setCambio(false)} />}
    </>
  );
}
