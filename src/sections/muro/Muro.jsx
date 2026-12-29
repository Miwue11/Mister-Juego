// Tablón de la liga, como el de Mister: cada suceso es un anuncio. En los fichajes se pueden
// desplegar las pujas de los demás; en las jornadas, la clasificación con los premios. El día del cierre de
// una jornada, su crónica abre el tablón; después queda en una línea dentro de su anuncio.
import { VerJugador } from "../../components/VerJugador.jsx";
import { VerEquipo, EnlaceMiembro } from "../../components/VerEquipo.jsx";
import { Icono } from "../../components/Iconos.jsx";
import { useState } from "react";
import { Empty } from "../../components/Card.jsx";
import { Esqueleto } from "../../components/Esqueleto.jsx";
import { Foto, Miembro, PosTag } from "../../components/ui.jsx";
import { useEventosLiga } from "../../hooks/useEventosLiga.js";
import { displayName, formatMillions, formatWhen } from "../../lib/format.js";
import { useJuego } from "../../state/JuegoProvider.jsx";
import { Cronica } from "../../components/jornada/Cronica.jsx";
import { CronicaBreve } from "../../components/jornada/CronicaBreve.jsx";
import { cronicaDeEvento, eventoDePortada } from "../../lib/cronica/deEvento.js";

const TIPO = {
  fichaje: ["Fichaje", "fichaje"], clausulazo: ["Clausulazo", "rayo"], venta: ["Venta", "billete"], traspaso: ["Traspaso", "traspaso"],
  cesion: ["Cesión", "cesion"], cierre: ["Mercado", "campana"], jornada: ["Jornada", "trofeo"], propuesta: ["Votación", "urna"], voto: ["Votación", "urna"], baja: ["Baja", "salida"],
  clausula: ["Cláusula", "candado"]
};
const FILTROS = [["todo", "Todo"], ["mercado", "Mercado"], ["jornada", "Jornadas"], ["mio", "Lo mío"]];
const DE_MERCADO = new Set(["fichaje", "clausulazo", "venta", "traspaso", "cesion", "cierre", "clausula"]);

const Quien = ({ m }) => (m === "liga" ? <span className="tag">La liga</span> : m === "mercado" ? <span className="tag">Mercado</span> : m === "maquina" ? <span className="tag">Máquina</span> : <EnlaceMiembro m={m} />);

// De quién a quién va el jugador en cada tipo de anuncio.
function trayecto(e) {
  switch (e.tipo) {
    case "fichaje": return [e.otro || "mercado", e.autor];
    case "clausulazo": return [e.otro, e.autor];
    case "venta": return [e.autor, e.a === "liga" ? "liga" : "maquina"];
    case "traspaso": return [e.autor, e.otro];
    case "cesion": return [e.otro, e.autor];
    default: return null;
  }
}

// Sección «Tablón»: fichajes, ventas, clausulazos y jornadas de la liga.
export function Muro({ goTo }) {
  const j = useJuego();
  const [filtro, setFiltro] = useState("todo");
  const [ampliado, setAmpliado] = useState(false);
  const { eventos, cargando, hayMas } = useEventosLiga(j.codigo, ampliado);
  const rows = eventos
    .filter(e => e.publico)
    .filter(e => filtro === "todo" || (filtro === "mercado" && DE_MERCADO.has(e.tipo)) || (filtro === "jornada" && e.tipo === "jornada")
      || (filtro === "mio" && (e.autor === j.me || e.otro === j.me || e.ranking?.some(r => r.m === j.me))))
    .slice(0, ampliado ? 120 : 60);
  const portada = filtro === "todo" || filtro === "jornada" ? eventoDePortada(j, rows) : null;
  return (
    <>
      <div className="chips tablon-filtros" role="tablist" aria-label="Filtrar el tablón">
        {FILTROS.map(([k, t]) => <button key={k} role="tab" aria-selected={filtro === k} className={`chip-f ${filtro === k ? "on" : ""}`} onClick={() => setFiltro(k)}>{t}</button>)}
      </div>
      {portada && <Cronica j={j} c={cronicaDeEvento(j, portada)} />}
      {cargando ? <Esqueleto /> : !rows.length ? <Empty>Aún no hay anuncios.</Empty> : rows.map(e => <Anuncio key={e.id} e={e} j={j} goTo={goTo} sinCronica={e === portada} />)}
      {hayMas && <button className="act-mas-grande" onClick={() => setAmpliado(true)}>Ver más anuncios</button>}
    </>
  );
}

// Un anuncio del tablón (fichaje, venta, clausulazo…).
function Anuncio({ e, j, goTo, sinCronica }) {
  const [abierto, setAbierto] = useState(false);
  const [label, icono] = TIPO[e.tipo] || ["Aviso", "punto"];
  const p = e.jugador ? { ...j.porId[e.jugador], id: e.jugador } : null;
  const ruta = trayecto(e);
  const pujas = [...(e.pujas || [])].sort((a, b) => b.c - a.c);
  const perdidas = e.tipo === "fichaje" ? pujas.filter(x => !(x.m === e.autor && x.c === e.cantidad)) : pujas;
  const mio = e.autor === j.me || e.otro === j.me;

  if (e.tipo === "jornada" && e.ranking) return <AnuncioJornada e={e} j={j} goTo={goTo} cronica={sinCronica ? null : cronicaDeEvento(j, e)} />;

  return (
    <article className={`anuncio t-${e.tipo} ${mio ? "mio" : ""}`}>
      <header><span className="anuncio-tipo"><Icono n={icono} /> {label}</span><time className="sub">{formatWhen(e.ts)}</time></header>
      {p ? (
        <div className="anuncio-cuerpo">
          <VerJugador id={p.id} label={`Ver a ${p.n || "este jugador"}`}><Foto p={p} /></VerJugador>
          <div className="anuncio-info">
            <div className="anuncio-nombre">{p.pos ? <PosTag pos={p.pos} /> : null}<VerJugador id={p.id}><b>{p.n || "Jugador"}</b></VerJugador></div>
            {ruta && <div className="anuncio-ruta"><Quien m={ruta[0]} /><span aria-label="a">→</span><Quien m={ruta[1]} /></div>}
            {e.tipo === "clausula" && <div className="anuncio-ruta"><Quien m={e.autor} /><span className="mono">{formatMillions(e.antes)} → {formatMillions(e.despues)}</span></div>}
          </div>
          {e.cantidad ? <b className="anuncio-cant">{Math.round(e.cantidad).toLocaleString("es-ES")}</b> : null}
        </div>
      ) : <p className="anuncio-texto">{e.texto}</p>}
      {perdidas.length > 0 && (
        <>
          <button className="anuncio-mas" aria-expanded={abierto} onClick={() => setAbierto(!abierto)}>
            {abierto ? "Ocultar pujas" : `Ver ${pujas.length} puja${pujas.length === 1 ? "" : "s"}`}<span aria-hidden="true">{abierto ? "▴" : "▾"}</span>
          </button>
          {abierto && (
            <ol className="anuncio-pujas">
              {pujas.map((x, i) => {
                const gana = e.tipo === "fichaje" && x.m === e.autor && x.c === e.cantidad;
                return <li key={i} className={gana ? "gana" : ""}><EnlaceMiembro m={x.m} /><span className="mono">{x.c.toLocaleString("es-ES")}</span>{gana && <span className="tag v">Se lo lleva</span>}</li>;
              })}
              {e.tipo === "venta" && e.a === "liga" && <li className="gana"><span className="tag">La liga</span><span className="mono">{Math.round(e.cantidad).toLocaleString("es-ES")}</span><span className="tag v">Se lo lleva</span></li>}
            </ol>
          )}
        </>
      )}
    </article>
  );
}

// Anuncio de fin de jornada: clasificación, premios y la línea de la crónica.
function AnuncioJornada({ e, j, goTo, cronica }) {
  const [abierto, setAbierto] = useState(false);
  const lista = abierto ? e.ranking : e.ranking.slice(0, 3);
  const mejor = e.mejor ? { ...j.porId[e.mejor.id], id: e.mejor.id } : null;
  return (
    <article className="anuncio t-jornada">
      <header><span className="anuncio-tipo"><Icono n="trofeo" /> <button type="button" className="ver-jornada" onClick={() => goTo("jornada", { n: e.numero })}>Jornada {e.numero} →</button></span><time className="sub">{formatWhen(e.ts)}</time></header>
      <ol className="anuncio-ranking">
        {lista.map(r => (
          <li key={r.m} className={r.m === j.me ? "yo" : ""}>
            <span className="puesto">{r.puesto}º</span><EnlaceMiembro m={r.m} n={e.numero} /><span className="mono pts">{r.pts} pts</span>
            <span className="mono premio">+{formatMillions(r.premio)}{r.ideal ? <small> ({r.ideal} ideal)</small> : null}</span>
          </li>
        ))}
      </ol>
      {e.ranking.length > 3 && (
        <button className="anuncio-mas" aria-expanded={abierto} onClick={() => setAbierto(!abierto)}>
          {abierto ? "Ver menos" : `Ver los ${e.ranking.length}`}<span aria-hidden="true">{abierto ? "▴" : "▾"}</span>
        </button>
      )}
      {(mejor || e.ultimo) && (
        <div className="anuncio-extra">
          {mejor && <span><Icono n="estrella" /> Mejor: <VerJugador id={mejor.id}><b>{mejor.n || "—"}</b></VerJugador> {e.mejor.pts} pts <VerEquipo m={e.mejor.m} n={e.numero}><span className="sub">({displayName(e.mejor.m)})</span></VerEquipo></span>}
          {e.ultimo && <span><Icono n="bajada" /> Farolillo rojo: <VerEquipo m={e.ultimo} n={e.numero}><b>{displayName(e.ultimo)}</b></VerEquipo></span>}
        </div>
      )}
      {cronica && <CronicaBreve j={j} c={cronica} />}
    </article>
  );
}
