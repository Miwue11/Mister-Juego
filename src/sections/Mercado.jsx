import { useMemo, useState } from "react";
import { Card, Empty } from "../components/Card.jsx";
import { MoneyInput } from "../components/MoneyInput.jsx";
import { Segmented } from "../components/Segmented.jsx";
import { Cuenta, Dato, Ficha, Hoja, Jugador, M, Miembro } from "../components/ui.jsx";
import { useAccion } from "../hooks/useAccion.js";
import { displayName, formatMillions, formatMoney, parseAmount, formatWhen } from "../lib/format.js";
import { cancelarOferta, clausulazo, ofertar, pujar, quitarPuja } from "../services/acciones.js";
import { useColeccion } from "../hooks/useColeccion.js";
import { Campo } from "../components/Campo.jsx";
import { useJuego } from "../state/JuegoProvider.jsx";
import { MIEMBROS, jornadaEnJuego } from "../../shared/reglas.js";

export function Mercado() {
  const j = useJuego();
  const [vista, setVista] = useState("mercado");
  return (
    <>
      <Segmented options={[{ value: "mercado", label: "Mercado" }, { value: "rivales", label: "Rivales" }]} value={vista} onChange={setVista} />
      {vista === "mercado" ? <Lista j={j} /> : <Rivales j={j} />}
    </>
  );
}

function Resumen({ j }) {
  if (!j.miEquipo) return null;
  return (
    <div className="datos">
      <Dato k="Saldo" v={formatMillions(j.miEquipo.saldo)} cls={j.miEquipo.saldo < 0 ? "bad" : ""} />
      <Dato k="Puja máx." v={formatMillions(j.pujaMax)} />
      <Dato k="Cierre" v={<Cuenta hasta={j.mercado?.cierre} />} />
    </div>
  );
}

function Lista({ j }) {
  const [sel, setSel] = useState(null);
  const items = useMemo(() => (j.mercado?.items || []).map(i => ({ ...j.porId[i.id], ...i, valor: j.valorDe(i.id) })).sort((a, b) => b.valor - a.valor), [j.mercado, j.porId, j.valorDe]);
  const puja = id => j.misPujas.find(p => p.playerId === id);
  if (!j.mercado) return <Empty>El mercado abre en la primera revisión del árbitro.</Empty>;
  const ult = j.mercado.ultimoCierre;
  return (
    <>
      <Resumen j={j} />
      {j.mercado.pretemporada && <p className="note">Pretemporada: mercado doble hasta la primera jornada.</p>}
      <Card>
        {items.map(p => (
          <Jugador key={p.id} p={p} onClick={() => setSel(p)}
            sub={p.vendedor ? <Miembro m={p.vendedor} /> : p.hasta && p.hasta <= j.mercado.cierre + 6e4 ? <span className="tag a">Último día</span> : null}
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

export function HojaPuja({ j, p, puja, onClose }) {
  const [txt, setTxt] = useState(formatMoney(puja?.cantidad || p.valor));
  const run = useAccion();
  const propio = !!j.me && p.vendedor === j.me;
  return (
    <Hoja title={p.n} onClose={onClose}>
      <Ficha p={p} valor={p.valor} />
      {propio ? <p className="note">Lo vendes tú. Quítalo desde Mi equipo.</p> : !j.me ? <p className="note">Vincúlate en Liga para pujar.</p> : !j.miEquipo ? <p className="note">Empieza tu equipo para pujar.</p> : (
        <>
          <MoneyInput id="puja" label={`Tu puja (mín. ${formatMillions(p.valor)} · máx. ${formatMillions(j.pujaMax)})`} value={txt} onChange={setTxt} />
          <div className="btns">
            <button className="btn ok" onClick={() => run(() => pujar(j.me, p.id, parseAmount(txt), j), puja ? "Puja cambiada" : "Puja hecha", onClose)}>{puja ? "Cambiar puja" : "Pujar"}</button>
            {puja && <button className="btn bad" onClick={() => run(() => quitarPuja(j.me, p.id), "Puja retirada", onClose)}>Retirar</button>}
          </div>
          <p className="note">Pujas secretas. Cierra a las {j.config.cierreHora}:00; si empatan, gana quien pujó antes.</p>
        </>
      )}
    </Hoja>
  );
}

function Rivales({ j }) {
  const [sel, setSel] = useState(null);
  const ahora = Date.now();
  const rivales = MIEMBROS.filter(m => m !== j.me && j.equipos[m]?.inicio);
  if (!rivales.length) return <Empty>Aún no hay rivales con equipo.</Empty>;
  return (
    <>
      <Resumen j={j} />
      {rivales.map(m => {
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

export function HojaClausula({ j, p, onClose }) {
  const run = useAccion();
  const [ok, setOk] = useState(false);
  const [oferta, setOferta] = useState(formatMoney(p.valor));
  const ofertas = useColeccion("juegoOfertas");
  const mia = ofertas.find(o => o.estado === "pendiente" && o.de === j.me && o.playerId === p.id);
  const blind = (p.blindadoHasta || 0) > Date.now();
  const enJuego = jornadaEnJuego(j.actual?.partidos);
  const saldo = j.miEquipo?.saldo || 0;
  return (
    <Hoja title={p.n} onClose={onClose}>
      <Ficha p={p} valor={p.valor} />
      <div className="datos">
        <Dato k="Cláusula" v={formatMillions(p.clausula)} />
        <Dato k="Dueño" v={displayName(p.dueno)} />
        <Dato k="Tu saldo" v={formatMillions(saldo)} cls={saldo < p.clausula ? "bad" : ""} />
      </div>
      <p className="note">De {displayName(p.dueno)}{blind ? ` · blindado hasta ${formatWhen(p.blindadoHasta)}` : ""}{p.cedidoA ? ` · cedido a ${displayName(p.cedidoA)}` : ""}</p>
      {j.miEquipo && !p.cedidoA && (
        <>
          {enJuego ? <p className="note warn">Jornada en juego: clausulazos cerrados hasta el último partido.</p> : !blind && (
            <div className="btns">
              {!ok ? <button className="btn ok" disabled={saldo < p.clausula} onClick={() => setOk(true)}>Clausulazo</button>
                : <button className="btn ok" onClick={() => run(() => clausulazo(j.me, p.id, j), `¡${p.n} es tuyo!`, onClose)}>Pagar {formatMillions(p.clausula)}</button>}
            </div>
          )}
          <h3 className="note">Oferta a {displayName(p.dueno)}</h3>
          {mia ? (
            <div className="row"><span>Ofreces <M v={mia.cantidad} /></span><button className="btn ghost sm" onClick={() => run(() => cancelarOferta(mia.id), "Oferta retirada")}>Retirar</button></div>
          ) : (
            <div className="grid2">
              <MoneyInput id="oferta" value={oferta} onChange={setOferta} />
              <div className="btns" style={{ marginTop: 0 }}><button className="btn" onClick={() => run(() => ofertar(j.me, p.id, parseAmount(oferta), j), "Oferta enviada")}>Ofrecer</button></div>
            </div>
          )}
        </>
      )}
    </Hoja>
  );
}
