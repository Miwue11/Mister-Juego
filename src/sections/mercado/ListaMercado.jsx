// ListaMercado de jugadores a la venta con filtros, orden, tus pujas y el resumen del último cierre.
import { useMemo, useState } from "react";
import { Card, Empty } from "../../components/Card.jsx";
import { Jugador, M, Miembro } from "../../components/ui.jsx";
import { formatWhen } from "../../lib/format.js";
import { ORDEN_M } from "./orden.js";
import { FiltroPos } from "./FiltroPos.jsx";
import { Resumen } from "./Resumen.jsx";
import { FilaMercado } from "./FilaMercado.jsx";
import { HojaFiltros } from "./HojaFiltros.jsx";
import { pasaFiltros } from "./filtros.js";
import { useAbrirJugador } from "../../state/pantallaJugador.js";

// Jugadores a la venta: filtros, lista, tus pujas y el último cierre.
export function ListaMercado({ j, posInicial, verOfertas }) {
  const abrir = useAbrirJugador();
  const [pos, setPos] = useState(posInicial);
  const [orden, setOrden] = useState("valor");
  const [precio, setPrecio] = useState(0);
  const [origen, setOrigen] = useState(0);
  const [filtrando, setFiltrando] = useState(false);
  const activos = (precio ? 1 : 0) + (origen ? 1 : 0);
  const quitar = () => { setPrecio(0); setOrigen(0); };
  const todos = useMemo(() => (j.mercado?.items || []).map(i => ({ ...j.porId[i.id], ...i, valor: j.valorDe(i.id) })), [j.mercado, j.porId, j.valorDe]);
  const items = useMemo(() => todos.filter(p => (!pos || p.pos === pos) && pasaFiltros(p, precio, origen)).sort((a, b) => ORDEN_M[orden][1](b) - ORDEN_M[orden][1](a)), [todos, pos, orden, precio, origen]);
  const puja = id => j.misPujas.find(p => p.playerId === id);
  if (!j.mercado) return <Empty>El mercado abre en la primera revisión del árbitro.</Empty>;
  const ult = j.mercado.ultimoCierre;
  return (
    <>
      <Resumen j={j} verOfertas={verOfertas} />
      <FiltroPos pos={pos} setPos={setPos} activos={activos} onFiltros={() => setFiltrando(true)} />
      {filtrando && <HojaFiltros {...{ precio, setPrecio, origen, setOrigen, orden, setOrden, activos, quitar }} cuantos={items.length} onClose={() => setFiltrando(false)} />}
      {!items.length && <Empty>Ningún jugador con esos filtros. Entran nuevos a las {j.config.cierreHora}:00.</Empty>}
      <Card>
        {items.map(p => <FilaMercado key={p.id} j={j} p={p} puja={puja(p.id)} abrir={abrir} />)}
      </Card>
      {ult?.ventas?.length > 0 && (
        <Card title={`Último cierre, ${formatWhen(ult.ts)}`}>
          {ult.ventas.map(v => (
            <Jugador key={v.id} p={{ ...j.porId[v.id], id: v.id }} sub={<><Miembro m={v.comprador} />{v.vendedor && <>← <Miembro m={v.vendedor} /></>}<span className="sub">{v.pujas} puja{v.pujas === 1 ? "" : "s"}</span></>}
              right={<M v={v.cantidad} />} />
          ))}
        </Card>
      )}
    </>
  );
}
