// Bloque de inicio «Novedades del mercado»: los jugadores que han entrado hoy y abren su pantalla al tocarlos.
import { useState } from "react";
import { useAbrirJugador } from "../../state/pantallaJugador.js";
import { Delta, Escudo, Foto, PosTag, Pts, Racha, Rival } from "../../components/ui.jsx";
import { formatMoney } from "../../lib/format.js";
import { hace } from "./actividad.js";
import { Avatar } from "../../components/Avatar.jsx";

// Jugadores que acaban de entrar al mercado (los de la última tanda y los que ponen a la venta los demás).
export function NovedadesMercado({ j, goTo }) {
  const abrir = useAbrirJugador();
  const [todos, setTodos] = useState(false);
  const items = j.mercado?.items || [];
  const ultima = Math.max(0, ...items.filter(i => !i.vendedor).map(i => +i.desde || 0));
  const nuevos = items.filter(i => i.vendedor ? i.vendedor !== j.me : (+i.desde || 0) >= ultima - 6e4)
    .map(i => ({ ...j.porId[i.id], ...i, id: i.id, valor: j.valorDe(i.id) }))
    .sort((a, b) => b.valor - a.valor);
  if (!nuevos.length) return null;
  const lista = todos ? nuevos : nuevos.slice(0, 3);
  return (
    <section className="act-card">
      <header><span>Novedades mercado</span>{ultima ? <time>{hace(ultima)}</time> : null}</header>
      {lista.map(p => (
        <button key={p.id} className="act-fila act-merc" onClick={() => abrir(p.id)}>
          <span className="act-lado"><Escudo eq={p.eq} esc={p.esc} size={26} /><PosTag pos={p.pos} /><span className="act-avg">{p.pts ?? "–"}</span></span>
          <span className="act-foto"><Foto p={p} /></span>
          <span className="act-info">
            <b className="act-nombre">{p.n || "Jugador"}</b>
            <span className="act-valor">{formatMoney(p.valor)}<Delta v={p.v} vp={p.vp} /></span>
            <span className="act-stats"><Pts v={p.avg} /><Racha r={p.r} /><Rival eq={p.eq} />{p.vendedor && <Avatar m={p.vendedor} mini />}</span>
          </span>
        </button>
      ))}
      {nuevos.length > 3 && <button className="act-mas" onClick={() => (todos ? goTo("mercado") : setTodos(true))}>{todos ? "Ir al mercado" : "Ver más"}</button>}
    </section>
  );
}
