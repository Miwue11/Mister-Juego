// Pestaña Rivales: el equipo de cada miembro, para ver sus jugadores, cláusulas y hacer ofertas.
import { useState } from "react";
import { Card, Empty } from "../../components/Card.jsx";
import { Jugador, M, Miembro } from "../../components/ui.jsx";
import { displayName, formatMillions } from "../../lib/format.js";
import { Campo } from "../../components/Campo.jsx";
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
        const pl = j.plantillaDe(m).filter(p => p.dueno === m || p.cedidoPor).sort((a, b) => a.pos - b.pos || b.valor - a.valor);
        const porId = Object.fromEntries(pl.map(p => [p.id, p]));
        const al = j.equipos[m].alineacion || { formacion: "4-4-2", titulares: [], banquillo: [] };
        const titulares = (al.titulares || []).filter(id => porId[id]);
        const banquillo = (al.banquillo || []).filter(id => porId[id]);
        const resto = pl.filter(p => !titulares.includes(p.id) && !banquillo.includes(p.id));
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
            <Campo formacion={al.formacion} titulares={titulares} porId={porId} capitan={al.capitan} conCapitan={j.config.capitan}
              onHueco={() => {}} onJugador={id => setSel(porId[id])} dato={p => `Cl. ${formatMillions(p.clausula)}`} soloVer />
            {banquillo.length > 0 && <h3><span>Banquillo</span><span>{banquillo.length}</span></h3>}
            {banquillo.map(id => fila(porId[id]))}
            {resto.length > 0 && <h3><span>Fuera</span><span>{resto.length}</span></h3>}
            {resto.map(fila)}
          </Card>
        );
      })}
      {sel && <HojaClausula j={j} p={sel} onClose={() => setSel(null)} />}
    </>
  );
}
