// Pestaña Rivales: el equipo de cada miembro, para ver sus jugadores, cláusulas y hacer ofertas.
import { useState } from "react";
import { Card, Empty } from "../../components/Card.jsx";
import { Jugador, M, Miembro } from "../../components/ui.jsx";
import { displayName, formatMillions } from "../../lib/format.js";
import { EquipoMiembro, repartoEquipo } from "../../components/EquipoMiembro.jsx";
import { memberStyle } from "../../lib/members.js";
import { Resumen } from "./Resumen.jsx";
import { HojaClausula } from "./HojaClausula.jsx";

// Chips con cada rival y su campo, banquillo y resto de jugadores.
export function Rivales({ j }) {
  const [sel, setSel] = useState(null);
  const ahora = Date.now();
  const rivales = j.miembros.filter(m => m !== j.me && j.equipos[m]?.inicio);
  const [ver, setVer] = useState(null);
  if (!rivales.length) return <Empty>Aún no hay rivales con equipo.</Empty>;
  const actual = rivales.includes(ver) ? ver : rivales[0];
  return (
    <>
      <Resumen j={j} />
      <div className="chips rivales-chips">
        {rivales.map(m => <button key={m} type="button" className={`chip-f ${m === actual ? "on" : ""}`} style={memberStyle(m)} onClick={() => setVer(m)}>{displayName(m)}</button>)}
      </div>
      {[actual].map(m => {
        const { al } = repartoEquipo(j, m);
        const fila = p => {
          const blind = (p.blindadoHasta || 0) > ahora;
          return (
            <Jugador key={p.id} p={p} className={blind || p.cedidoA ? "dim" : ""} onClick={() => setSel(p)}
              sub={blind ? <span className="tag">Blindado</span> : p.cedidoA ? <span className="tag">Cedido</span> : p.subidas ? <span className="tag">+{p.subidas}</span> : null}
              right={<M v={p.clausula} />} />
          );
        };
        return (
          <Card key={m} className="lineas">
            <div className="row"><h2><Miembro m={m} /></h2><span className="sub">{al.formacion} · {formatMillions(j.valorPlantilla(m))}</span></div>
            <EquipoMiembro j={j} m={m} fila={fila} onJugador={setSel} dato={p => `Cl. ${formatMillions(p.clausula)}`} />
          </Card>
        );
      })}
      {sel && <HojaClausula j={j} p={sel} onClose={() => setSel(null)} />}
    </>
  );
}
