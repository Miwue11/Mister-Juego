// Tarjeta de inicio de un fichaje o venta: el jugador, quién compra y vende, y por cuánto.
import { VerEquipo } from "../../components/VerEquipo.jsx";
import { useAbrirJugador } from "../../state/pantallaJugador.js";
import { useState } from "react";
import { Escudo, Foto, PosTag } from "../../components/ui.jsx";
import { displayName, formatMoney } from "../../lib/format.js";
import { Avatar, nombreDe } from "../../components/Avatar.jsx";

const CHEVRON = <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>;
// Quién da y quién recibe al jugador en cada tipo de transacción.
const RUTA = {
  fichaje: e => [e.otro || "mercado", e.autor], clausulazo: e => [e.otro, e.autor], venta: e => [e.autor, e.a === "liga" ? "liga" : "mercado"],
  traspaso: e => [e.autor, e.otro], cesion: e => [e.otro, e.autor]
};

// «Pau Cubarsí cambia de Mercado a Carlos»: foto, de quién a quién y por cuánto. En los fichajes,
// la flecha despliega las pujas de los demás.
export function Transaccion({ e, j }) {
  const [abierto, setAbierto] = useState(false);
  const abrir = useAbrirJugador();
  const p = { ...j.porId[e.jugador], id: e.jugador };
  const [de, a] = (RUTA[e.tipo] || RUTA.fichaje)(e);
  const pujas = [...(e.pujas || [])].sort((x, y) => y.c - x.c);
  const verbo = e.tipo === "cesion" ? "se cede de" : e.tipo === "clausulazo" ? "clausulado de" : "cambia de";
  const mio = de === j.me || a === j.me;
  return (
    <div className={`act-item ${mio ? "mio" : ""}`}>
      <p className="act-frase"><button type="button" className="act-nombre" onClick={() => abrir(p.id)}>{p.n || "Jugador"}</button> {verbo} <VerEquipo m={de}><b>{nombreDe(de)}</b></VerEquipo> a <VerEquipo m={a}><b>{nombreDe(a)}</b></VerEquipo>{e.tipo === "clausulazo" && <span className="act-tag cl">Clausulazo</span>}</p>
      <div className="act-fila">
        <span className="act-lado"><Escudo eq={p.eq} esc={p.esc} size={26} />{p.pos ? <PosTag pos={p.pos} /> : null}<span className="act-avg">{p.pts ?? "–"}</span></span>
        <button type="button" className="act-foto" onClick={() => abrir(p.id)} aria-label={`Ver a ${p.n || "este jugador"}`}><Foto p={p} /></button>
        <span className="act-ruta"><Avatar m={de} /><span className="act-flecha" aria-label="a">→</span><Avatar m={a} /></span>
        <b className="act-cant">{e.cantidad ? formatMoney(e.cantidad) : "–"}</b>
        {pujas.length > 0 && (
          <button className={`act-chev ${abierto ? "on" : ""}`} aria-expanded={abierto} aria-label={abierto ? "Ocultar pujas" : "Ver pujas"} onClick={() => setAbierto(!abierto)}>
            {CHEVRON}
          </button>
        )}
      </div>
      {abierto && <Pujas e={e} pujas={pujas} />}
    </div>
  );
}


// Lista desplegada de pujas (la ganadora resaltada; en las ventas a la liga, su oferta al final).
function Pujas({ e, pujas }) {
  return (
    <ol className="act-pujas">
      {pujas.map((x, i) => {
        const gana = e.tipo === "fichaje" && x.m === e.autor && x.c === e.cantidad;
        return <li key={i} className={gana ? "gana" : ""}><Avatar m={x.m} mini /><span><VerEquipo m={x.m}>{displayName(x.m)}</VerEquipo></span><b>{formatMoney(x.c)}</b></li>;
      })}
      {e.tipo === "venta" && e.a === "liga" && <li className="gana"><Avatar m="liga" mini /><span>La liga</span><b>{formatMoney(e.cantidad)}</b></li>}
    </ol>
  );
}
