// Sección «Inicio», como la portada de Mister: tu marcador arriba y debajo la actividad de la liga
// (novedades del mercado, fichajes, cláusulas, jornadas…), agrupada en tarjetas de la más nueva a la más vieja.
import { useMemo, useState } from "react";
import { Empty } from "../components/Card.jsx";
import { Cuenta, Delta, Escudo, Foto, PosTag, Pts, Racha, Rival } from "../components/ui.jsx";
import { useColeccion } from "../hooks/useColeccion.js";
import { displayName, formatMillions, formatMoney } from "../lib/format.js";
import { memberStyle } from "../lib/members.js";
import { useJuego } from "../state/JuegoProvider.jsx";

const TRANS = new Set(["fichaje", "clausulazo", "venta", "traspaso", "cesion"]);
// Cada evento cae en un grupo; los seguidos del mismo grupo van en la misma tarjeta.
const grupoDe = e => (TRANS.has(e.tipo) ? "trans" : e.tipo === "clausula" ? "clausula" : e.tipo + ":" + e.id);
const HUECO = 12 * 36e5; // dos tandas separadas más de 12 h son tarjetas distintas

// «5 min», «7h», «3d».
export function hace(ts) {
  const s = Math.max(0, (Date.now() - (ts || 0)) / 1000);
  if (s < 3600) return `${Math.max(1, Math.round(s / 60))} min`;
  if (s < 86400) return `${Math.round(s / 3600)}h`;
  return `${Math.round(s / 86400)}d`;
}

// Junta los eventos seguidos del mismo tipo (como Mister: «Nuevas transacciones», «Fin de la jornada»…).
function agrupar(eventos) {
  const out = [];
  for (const e of eventos) {
    const g = grupoDe(e), ult = out[out.length - 1];
    if (ult && ult.g === g && ult.items[ult.items.length - 1].ts - e.ts < HUECO) ult.items.push(e);
    else out.push({ g, items: [e] });
  }
  return out;
}

// Sección «Inicio».
export function Inicio({ goTo }) {
  const j = useJuego();
  const [cuantos, setCuantos] = useState(10);
  const eventos = useColeccion(`ligas/${j.codigo}/juegoEventos`, { order: { field: "ts", dir: "desc" }, max: 150 });
  const grupos = useMemo(() => agrupar(eventos.filter(e => e.publico && e.tipo !== "aviso")), [eventos]);
  return (
    <div className="act">
      <Marcador j={j} goTo={goTo} />
      <h2 className="act-titulo">Actividad</h2>
      <NovedadesMercado j={j} goTo={goTo} />
      {grupos.slice(0, cuantos).map(gr => <Grupo key={gr.items[0].id} gr={gr} j={j} goTo={goTo} />)}
      {!grupos.length && <Empty>Aún no ha pasado nada en la liga.</Empty>}
      {grupos.length > cuantos && <button className="act-mas-grande" onClick={() => setCuantos(c => c + 10)}>Ver más actividad</button>}
    </div>
  );
}

// Tu puesto, tus puntos y lo que falta para el cierre del mercado.
function Marcador({ j, goTo }) {
  const filas = Object.entries(j.equipos).filter(([, e]) => e.inicio)
    .map(([m, e]) => ({ m, total: e.total || 0, valor: j.valorPlantilla(m) }))
    .sort((a, b) => b.total - a.total || b.valor - a.valor);
  const i = filas.findIndex(f => f.m === j.me);
  const cierre = j.mercado?.cierre;
  return (
    <div className="act-marcador">
      <button onClick={() => goTo("jornada")}><small>Puesto</small><b>{i >= 0 ? `${i + 1}º` : "–"}</b><span>de {filas.length || "–"}</span></button>
      <button onClick={() => goTo("jornada")}><small>Puntos</small><b>{i >= 0 ? filas[i].total : "–"}</b><span>{j.actual?.numero ? `Jornada ${j.actual.numero}` : ""}</span></button>
      <button onClick={() => goTo("mercado")}><small>Cierre</small><b className="act-cuenta">{cierre && cierre > Date.now() ? <Cuenta hasta={cierre} /> : "–"}</b><span>mercado</span></button>
    </div>
  );
}

// Jugadores que acaban de entrar al mercado (los de la última tanda y los que ponen a la venta los demás).
function NovedadesMercado({ j, goTo }) {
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
        <button key={p.id} className="act-fila act-merc" onClick={() => goTo("mercado")}>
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

// Círculo con la inicial y el color de un miembro; el mercado, la máquina y la liga llevan un icono.
function Avatar({ m, mini = false }) {
  if (!m || m === "mercado" || m === "maquina" || m === "liga") {
    return (
      <span className={`act-av sis ${mini ? "mini" : ""}`} title={m === "liga" ? "La liga" : "Mercado"}>
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 4h16v16H4zM4 12h16M12 4v16M9 4v4h6V4M9 20v-4h6v4" /></svg>
      </span>
    );
  }
  return <span className={`act-av ${mini ? "mini" : ""}`} style={memberStyle(m)} title={displayName(m)}>{displayName(m).charAt(0).toUpperCase()}</span>;
}
const nombreDe = m => (!m || m === "mercado" || m === "maquina" ? "Mercado" : m === "liga" ? "La liga" : displayName(m));

// Una tarjeta del inicio, según el tipo de grupo.
function Grupo({ gr, j, goTo }) {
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
