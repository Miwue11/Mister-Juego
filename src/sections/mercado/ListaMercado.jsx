// ListaMercado de jugadores a la venta con filtros, orden, tus pujas y el resumen del último cierre.
import { useMemo, useState } from "react";
import { Card, Empty } from "../../components/Card.jsx";
import { Jugador, M, Miembro } from "../../components/ui.jsx";
import { formatMillions, formatWhen } from "../../lib/format.js";
import { ORDEN_M } from "./orden.js";
import { FiltroPos } from "./FiltroPos.jsx";
import { Resumen } from "./Resumen.jsx";
import { HojaPuja } from "./HojaPuja.jsx";

// Jugadores a la venta: filtros, lista, tus pujas y el último cierre.
export function ListaMercado({ j, posInicial }) {
  const [sel, setSel] = useState(null);
  const [pos, setPos] = useState(posInicial);
  const [orden, setOrden] = useState("valor");
  const todos = useMemo(() => (j.mercado?.items || []).map(i => ({ ...j.porId[i.id], ...i, valor: j.valorDe(i.id) })), [j.mercado, j.porId, j.valorDe]);
  const cuenta = useMemo(() => todos.reduce((a, p) => ({ ...a, [p.pos]: (a[p.pos] || 0) + 1, 0: (a[0] || 0) + 1 }), {}), [todos]);
  const items = useMemo(() => todos.filter(p => !pos || p.pos === pos).sort((a, b) => ORDEN_M[orden][1](b) - ORDEN_M[orden][1](a)), [todos, pos, orden]);
  const puja = id => j.misPujas.find(p => p.playerId === id);
  if (!j.mercado) return <Empty>El mercado abre en la primera revisión del árbitro.</Empty>;
  const ult = j.mercado.ultimoCierre;
  return (
    <>
      <Resumen j={j} />
      {j.mercado.pretemporada && <p className="note">Pretemporada: mercado doble hasta la primera jornada.</p>}
      <div className="filtros">
        <FiltroPos pos={pos} setPos={setPos} cuenta={cuenta} />
        <select value={orden} onChange={e => setOrden(e.target.value)} aria-label="Ordenar por">{Object.entries(ORDEN_M).map(([k, [l]]) => <option key={k} value={k}>Ordenar: {l}</option>)}</select>
      </div>
      {!items.length && <Empty>No hay {["", "porteros", "defensas", "medios", "delanteros"][pos]} en el mercado hoy. Entran 8 nuevos a las {j.config.cierreHora}:00.</Empty>}
      <Card>
        {items.map(p => (
          <Jugador key={p.id} p={p} onClick={() => setSel(p)}
            sub={p.vendedor === j.me ? <span className="tag v">En venta · tuyo</span> : p.vendedor ? <Miembro m={p.vendedor} /> : p.hasta && p.hasta <= j.mercado.cierre + 6e4 ? <span className="tag a">Último día</span> : null}
            right={<><M v={p.valor} />{puja(p.id) && <span className="tag v">Tu puja {formatMillions(puja(p.id).cantidad)}</span>}</>} />
        ))}
      </Card>
      {ult?.ventas?.length > 0 && (
        <Card title={`Último cierre · ${formatWhen(ult.ts)}`}>
          {ult.ventas.map(v => (
            <Jugador key={v.id} p={{ ...j.porId[v.id], id: v.id }} sub={<><Miembro m={v.comprador} />{v.vendedor && <>← <Miembro m={v.vendedor} /></>}<span className="sub">{v.pujas} puja{v.pujas === 1 ? "" : "s"}</span></>}
              right={<M v={v.cantidad} />} />
          ))}
        </Card>
      )}
      {sel && <HojaPuja j={j} p={sel} puja={puja(sel.id)} onClose={() => setSel(null)} />}
    </>
  );
}
