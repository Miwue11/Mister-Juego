// Tarjetas de la actividad: transacciones, cláusulas, fin de jornada y avisos sueltos.
import { useState } from "react";
import { Escudo, Foto, PosTag } from "../../components/ui.jsx";
import { displayName, formatMillions, formatMoney } from "../../lib/format.js";
import { hace } from "./actividad.js";
import { Avatar, nombreDe } from "./Avatar.jsx";

// Una tarjeta del inicio, según el tipo de grupo.
export function Grupo({ gr, j, goTo }) {
  const [todos, setTodos] = useState(false);
  const e0 = gr.items[0];
  if (gr.g === "trans" || gr.g === "clausula") {
    const lista = todos ? gr.items : gr.items.slice(0, 4);
    const subidas = gr.items.every(e => e.despues >= e.antes), bajadas = gr.items.every(e => e.despues < e.antes);
    const titulo = gr.g === "trans" ? "Nuevas transacciones en el mercado" : subidas ? "Nuevas subidas de cláusulas" : bajadas ? "Nuevas bajadas de cláusulas" : "Cambios de cláusulas";
    return (
      <section className="act-card">
        <header><span>{titulo}</span><time>{hace(e0.ts)}</time></header>
        {lista.map(e => (gr.g === "trans" ? <Transaccion key={e.id} e={e} j={j} /> : <Clausula key={e.id} e={e} j={j} />))}
        {gr.items.length > 4 && <button className="act-mas" onClick={() => setTodos(!todos)}>{todos ? "Ver menos" : `Ver más (${gr.items.length - 4})`}</button>}
      </section>
    );
  }
  if (e0.tipo === "jornada" && e0.ranking) return <FinJornada e={e0} j={j} goTo={goTo} />;
  const [icono, titulo, tab] = {
    cierre: ["🔔", "Mercado cerrado", "mercado"], propuesta: ["🗳️", "Nueva votación", "votos"], voto: ["🗳️", "Votación cerrada", "votos"],
    baja: ["👋", "Baja en la liga", null], inicio: ["🚀", "¡Arranca la liga!", "mercado"]
  }[e0.tipo] || ["📣", e0.titulo || "Aviso", e0.tab || null];
  const Tag = tab ? "button" : "div";
  return (
    <section className="act-card">
      <header><span>{titulo}</span><time>{hace(e0.ts)}</time></header>
      <Tag className="act-fila act-aviso" {...(tab ? { onClick: () => goTo(tab) } : {})}>
        <span className="act-emoji" aria-hidden="true">{icono}</span><span>{e0.texto}</span>
      </Tag>
    </section>
  );
}

// «Pau Cubarsí cambia de Mercado a Carlos»: foto, de quién a quién y por cuánto. En los fichajes,
// la flecha despliega las pujas de los demás.
function Transaccion({ e, j }) {
  const [abierto, setAbierto] = useState(false);
  const p = { ...j.porId[e.jugador], id: e.jugador };
  const [de, a] = {
    fichaje: [e.otro || "mercado", e.autor], clausulazo: [e.otro, e.autor], venta: [e.autor, e.a === "liga" ? "liga" : "mercado"],
    traspaso: [e.autor, e.otro], cesion: [e.otro, e.autor]
  }[e.tipo];
  const pujas = [...(e.pujas || [])].sort((x, y) => y.c - x.c);
  const verbo = e.tipo === "cesion" ? "se cede de" : e.tipo === "clausulazo" ? "clausulado de" : "cambia de";
  const mio = de === j.me || a === j.me;
  return (
    <div className={`act-item ${mio ? "mio" : ""}`}>
      <p className="act-frase"><b>{p.n || "Jugador"}</b> {verbo} <b>{nombreDe(de)}</b> a <b>{nombreDe(a)}</b>{e.tipo === "clausulazo" && <span className="act-tag cl">Clausulazo</span>}</p>
      <div className="act-fila">
        <span className="act-lado"><Escudo eq={p.eq} esc={p.esc} size={26} />{p.pos ? <PosTag pos={p.pos} /> : null}<span className="act-avg">{p.pts ?? "–"}</span></span>
        <span className="act-foto"><Foto p={p} /></span>
        <span className="act-ruta"><Avatar m={de} /><span className="act-flecha" aria-label="a">→</span><Avatar m={a} /></span>
        <b className="act-cant">{e.cantidad ? formatMoney(e.cantidad) : "–"}</b>
        {pujas.length > 0 && (
          <button className={`act-chev ${abierto ? "on" : ""}`} aria-expanded={abierto} aria-label={abierto ? "Ocultar pujas" : "Ver pujas"} onClick={() => setAbierto(!abierto)}>
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
          </button>
        )}
      </div>
      {abierto && (
        <ol className="act-pujas">
          {pujas.map((x, i) => {
            const gana = (e.tipo === "fichaje" && x.m === e.autor && x.c === e.cantidad);
            return <li key={i} className={gana ? "gana" : ""}><Avatar m={x.m} mini /><span>{displayName(x.m)}</span><b>{formatMoney(x.c)}</b></li>;
          })}
          {e.tipo === "venta" && e.a === "liga" && <li className="gana"><Avatar m="liga" mini /><span>La liga</span><b>{formatMoney(e.cantidad)}</b></li>}
        </ol>
      )}
    </div>
  );
}

// «Roger Brugué, de Agustín»: ↓ 4,42M → 22,09M.
function Clausula({ e, j }) {
  const p = { ...j.porId[e.jugador], id: e.jugador };
  const d = (e.despues || 0) - (e.antes || 0);
  return (
    <div className={`act-item ${e.autor === j.me ? "mio" : ""}`}>
      <p className="act-frase"><b>{p.n || "Jugador"}</b>, de <b>{displayName(e.autor)}</b></p>
      <div className="act-fila">
        <span className="act-lado"><Escudo eq={p.eq} esc={p.esc} size={26} />{p.pos ? <PosTag pos={p.pos} /> : null}<span className="act-avg">{p.pts ?? "–"}</span></span>
        <span className="act-foto"><Foto p={p} /></span>
        <span className={`act-dif ${d >= 0 ? "up" : "down"}`}>{d >= 0 ? "↑" : "↓"} {formatMillions(Math.abs(d)).replace(" M", "M")}</span>
        <span className="act-flecha" aria-hidden="true">→</span>
        <b className="act-cant">{formatMillions(e.despues).replace(" M", "M")}</b>
      </div>
    </div>
  );
}

// «Fin de la jornada 14»: los puestos con el premio de cada uno y sus puntos.
function FinJornada({ e, j, goTo }) {
  const mejor = e.mejor ? { ...j.porId[e.mejor.id], id: e.mejor.id } : null;
  return (
    <section className="act-card">
      <header><span>Fin de la <b>jornada {e.numero}</b></span><time>{hace(e.ts)}</time></header>
      {e.ranking.map(r => (
        <button key={r.m} className={`act-fila act-rank ${r.m === j.me ? "mio" : ""}`} onClick={() => goTo("jornada")}>
          <span className="act-puesto">{r.puesto}</span>
          <Avatar m={r.m} />
          <span className="act-info"><b className="act-nombre">{displayName(r.m)}</b><span className="act-premio">+{formatMoney(r.premio)}{r.ideal ? <small> · {r.ideal} en el once ideal</small> : null}</span></span>
          <span className="act-pts"><b>{r.pts}</b> <small>PTS</small></span>
        </button>
      ))}
      {(mejor || e.ultimo) && (
        <div className="act-extra">
          {mejor && <span>⭐ <b>{mejor.n || "—"}</b> {e.mejor.pts} pts <span className="sub">({displayName(e.mejor.m)})</span></span>}
          {e.ultimo && <span>🏮 Farolillo rojo: <b>{displayName(e.ultimo)}</b></span>}
        </div>
      )}
    </section>
  );
}
