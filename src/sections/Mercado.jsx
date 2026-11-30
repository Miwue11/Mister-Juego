import { useMemo, useState } from "react";
import { Card, Empty } from "../components/Card.jsx";
import { MoneyInput } from "../components/MoneyInput.jsx";
import { Segmented } from "../components/Segmented.jsx";
import { horaTanda } from "../lib/tanda.js";
import { BarraSaldo, Confirmar, Cuenta, Dato, Ficha, Hoja, Jugador, M, Miembro } from "../components/ui.jsx";
import { useAccion } from "../hooks/useAccion.js";
import { displayName, formatMillions, formatMoney, parseAmount, formatWhen } from "../lib/format.js";
import { cancelarOferta, clausulazo, ofertar, pujar, quitarPuja, responderOferta, responderOfertaMaquina } from "../services/acciones.js";
import { Campo } from "../components/Campo.jsx";
import { useJuego } from "../state/JuegoProvider.jsx";
import { memberStyle } from "../lib/members.js";
import { jornadaEnJuego } from "../../shared/reglas.js";

export function Mercado({ params = {} }) {
  const j = useJuego();
  const [vista, setVista] = useState(params.vista || "mercado");
  return (
    <>
      <Segmented options={[{ value: "mercado", label: "Mercado" }, { value: "rivales", label: "Rivales" }]} value={vista} onChange={setVista} />
      {vista === "mercado" ? <Lista j={j} posInicial={params.pos || 0} /> : <Rivales j={j} />}
      <BarraSaldo />
    </>
  );
}

const ORDEN_M = { valor: ["Valor", p => p.valor], pts: ["Puntos", p => p.pts || 0], avg: ["Media", p => p.avg || 0], sube: ["Sube hoy", p => (p.v || 0) - (p.vp || 0)], sale: ["Sale antes", p => -(p.hasta || 9e15)] };

function FiltroPos({ pos, setPos, cuenta }) {
  return (
    <div className="chips">
      {[[0, "Todos"], [1, "PT"], [2, "DF"], [3, "MC"], [4, "DL"]].map(([v, l]) => (
        <button key={v} type="button" className={`chip-f ${pos === v ? "on" : ""}`} onClick={() => setPos(v)}>{l}{cuenta ? <small> {cuenta[v] || 0}</small> : null}</button>
      ))}
    </div>
  );
}

function Resumen({ j }) {
  const [ver, setVer] = useState(false);
  const n = j.ofertasRecibidas;
  return (
    <>
      <div className="cierre-fila"><span className="sub">Cierra en</span><b><Cuenta hasta={j.mercado?.cierre} /></b><span className="sub">· {j.config.cierreHora}:00</span></div>
      {j.me && (n > 0 || j.misVentas.length > 0) && (
        <button type="button" className="ofertas-banner" onClick={() => setVer(true)}>
          <span>{n > 0 ? `${n} oferta${n === 1 ? "" : "s"} recibida${n === 1 ? "" : "s"}` : `${j.misVentas.length} en venta`}</span><span aria-hidden="true">→</span>
        </button>
      )}
      {ver && <OfertasRecibidas j={j} onClose={() => setVer(false)} />}
    </>
  );
}

const hace = ts => {
  const m = Math.round((Date.now() - ts) / 6e4);
  return m < 60 ? `hace ${Math.max(1, m)} min` : `hace ${Math.round(m / 60)} h`;
};

// Ofertas recibidas: las de la liga por tus jugadores en venta y las de otros jugadores.
function OfertasRecibidas({ j, onClose }) {
  const run = useAccion();
  const deMiembros = j.ofertas.filter(o => o.estado === "pendiente" && o.a === j.me);
  return (
    <Hoja title="Ofertas recibidas" onClose={onClose}>
      {j.misVentas.map(i => {
        const p = { ...j.porId[i.id], id: i.id, valor: j.valorDe(i.id) };
        const o = i.oferta;
        return (
          <div key={i.id} className="oferta-bloque">
            <Jugador p={p} right={<M v={p.valor} />} />
            {!o && <p className="note" style={{ marginLeft: 52 }}>Sin oferta aún. La liga ofrece a las {horaTanda()}.</p>}
            {o && (
              <div className={`oferta-card ${o.estado}`}>
                <div><span className="sub">La liga, {hace(o.ts)}</span><b className="oferta-cant">{(o.cantidad).toLocaleString("es-ES")}</b>
                  <small className={o.cantidad >= p.valor ? "ok" : "warn"}>{o.cantidad >= p.valor ? "+" : ""}{(((o.cantidad / p.valor) - 1) * 100).toFixed(1).replace(".", ",")} % sobre su valor</small></div>
                {o.estado === "pendiente" ? (
                  <div className="oferta-acc">
                    <button className="btn ghost" aria-label="Rechazar" onClick={() => run(() => responderOfertaMaquina(j.me, i.id, false), "Oferta rechazada")}>✕</button>
                    <button className="btn ok" aria-label="Aceptar" onClick={() => run(() => responderOfertaMaquina(j.me, i.id, true), `Aceptada: se cobra a las ${j.config.cierreHora}:00`, null, () => responderOfertaMaquina(j.me, i.id, false))}>✓</button>
                  </div>
                ) : <span className={`tag ${o.estado === "aceptada" ? "v" : ""}`}>{o.estado === "aceptada" ? `Aceptada · cobras a las ${j.config.cierreHora}:00` : `Rechazada · nueva oferta a las ${horaTanda()}`}</span>}
              </div>
            )}
          </div>
        );
      })}
      {deMiembros.map(o => {
        const p = { ...j.porId[o.playerId], id: o.playerId, valor: j.valorDe(o.playerId) };
        return (
          <div key={o.id} className="oferta-bloque">
            <Jugador p={p} right={<M v={p.valor} />} />
            <div className="oferta-card">
              <div><span className="sub"><Miembro m={o.de} /> {hace(o.ts)}</span><b className="oferta-cant">{o.cantidad.toLocaleString("es-ES")}</b></div>
              <div className="oferta-acc">
                <button className="btn ghost" aria-label="Rechazar" onClick={() => run(() => responderOferta(j.me, o, false, j), "Oferta rechazada")}>✕</button>
                <button className="btn ok" aria-label="Aceptar" onClick={() => run(() => responderOferta(j.me, o, true, j), "Vendido")}>✓</button>
              </div>
            </div>
          </div>
        );
      })}
      {!j.misVentas.length && !deMiembros.length && <p className="note">No tienes ofertas.</p>}
      <p className="note">La liga hace ofertas a las 5:00 y a las 17:00 por los jugadores que tengas en venta. Si aceptas, se cobra al cierre de las {j.config.cierreHora}:00, salvo que alguien puje más.</p>
    </Hoja>
  );
}

function Lista({ j, posInicial }) {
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

// Pujar: deslizador desde el valor hasta tu puja máxima, con la zona verde (te llega con tu saldo) y
// la ámbar (te endeudas); chips de % sobre el valor y cifra editable. La acción va arriba y la ficha debajo.
const PCTS = [0, 5, 10, 20, 30];
const PASO = 10000;

export function HojaPuja({ j, p, puja, onClose }) {
  const run = useAccion();
  const valor = p.valor;
  const saldo = j.miEquipo?.saldo || 0;
  const max = Math.max(valor, j.pujaMax);
  const [cant, setCant] = useState(Math.min(max, puja?.cantidad || valor));
  const [txt, setTxt] = useState(null);
  const propio = !!j.me && p.vendedor === j.me;
  const pct = valor ? (cant / valor - 1) * 100 : 0;
  const tras = saldo - cant;
  const zonaSaldo = max > valor ? Math.max(0, Math.min(100, ((saldo - valor) / (max - valor)) * 100)) : 100;
  const fijar = v => setCant(Math.max(valor, Math.min(max, Math.round(v / PASO) * PASO)));
  const anterior = puja?.cantidad;
  const deshacerPuja = anterior ? () => pujar(j.me, p.id, anterior, j) : () => quitarPuja(j.me, p.id);
  return (
    <Hoja title={p.n} onClose={onClose}>
      {propio ? <p className="note">Lo vendes tú. Quítalo desde Mi equipo.</p> : !j.me ? <p className="note">Elige quién eres en Liga para pujar.</p> : !j.miEquipo ? <p className="note">Empieza tu equipo para pujar.</p> : (
        <div className="puja">
          <div className="puja-top">
            <span className="k">Valor {formatMillions(valor)}</span>
            <label className="puja-cifra">
              <span className="sr-only">Tu puja</span>
              <input inputMode="decimal" value={txt ?? formatMillions(cant).replace(" M", "")} onFocus={e => { setTxt(String(cant / 1e6).replace(".", ",")); e.target.select(); }}
                onChange={e => setTxt(e.target.value)} onBlur={() => { const v = parseFloat(String(txt).replace(",", ".")); if (!isNaN(v)) fijar(v * 1e6); setTxt(null); }} />
              <span>M</span>
            </label>
            <span className={`puja-pct ${pct > 0 ? "up" : ""}`}>{pct > 0 ? `+${pct.toFixed(0)} %` : "al valor"}</span>
          </div>
          <input type="range" className="puja-range" min={valor} max={max} step={PASO} value={cant} onChange={e => setCant(+e.target.value)}
            style={{ "--zona": `${zonaSaldo}%` }} aria-label="Cantidad de la puja" />
          <div className="puja-escala"><span>valor</span>{zonaSaldo > 8 && zonaSaldo < 92 && <span style={{ left: `${zonaSaldo}%` }}>tu saldo</span>}<span>máx {formatMillions(max)}</span></div>
          <div className="chips">
            {PCTS.map(x => {
              const v = Math.round((valor * (1 + x / 100)) / PASO) * PASO;
              return <button key={x} type="button" className={`chip-f ${Math.abs(cant - v) < PASO ? "on" : ""}`} disabled={v > max} onClick={() => fijar(v)}>{x ? `+${x} %` : "Valor"}</button>;
            })}
          </div>
          <div className="puja-sum">
            <span>Prima <b>{formatMillions(cant - valor)}</b></span>
            <span>Saldo tras puja <b className={tras < 0 ? "warn" : "ok"}>{formatMillions(tras)}</b></span>
          </div>
          {tras < 0 && <p className="note warn">Te endeudas: tendrás que vender antes de 1 h del primer partido o puntuarás 0.</p>}
          <button className="btn ok cta" onClick={() => run(() => pujar(j.me, p.id, cant, j), puja ? "Puja cambiada" : "Puja hecha", onClose, deshacerPuja)}>
            {puja ? "Cambiar puja a" : "Pujar"} {formatMillions(cant)}
          </button>
          {puja && <button className="btn ghost cta2" onClick={() => run(() => quitarPuja(j.me, p.id), "Puja retirada", onClose, () => pujar(j.me, p.id, puja.cantidad, j))}>Retirar puja de {formatMillions(puja.cantidad)}</button>}
          <p className="note">Pujas secretas · cierra a las {j.config.cierreHora}:00 · si empatan, gana quien pujó antes.</p>
        </div>
      )}
      <Ficha p={p} valor={valor} />
    </Hoja>
  );
}

function Rivales({ j }) {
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

export function HojaClausula({ j, p, onClose }) {
  const run = useAccion();
  const [paso, setPaso] = useState(null);
  const [oferta, setOferta] = useState(formatMoney(p.valor));
  const mia = j.ofertas.find(o => o.estado === "pendiente" && o.de === j.me && o.playerId === p.id);
  const blind = (p.blindadoHasta || 0) > Date.now();
  const enJuego = !j.config.clausulasEnJornada && jornadaEnJuego(j.actual?.partidos);
  const saldo = j.miEquipo?.saldo || 0;
  const cantOferta = parseAmount(oferta) || 0;
  return (
    <Hoja title={p.n} onClose={onClose}>
      {j.miEquipo && !p.cedidoA && (
        <div className="acciones-top">
          <div className="cifras">
            <div><span className="k">Cláusula</span><b>{formatMillions(p.clausula)}</b></div>
            <div><span className="k">Dueño</span><b style={{ fontSize: 18 }}>{displayName(p.dueno)}</b></div>
            <div><span className="k">Tu saldo</span><b className={saldo < p.clausula ? "warn" : ""}>{formatMillions(saldo)}</b></div>
          </div>
          {paso === "clausula" ? (
            <Confirmar okLabel={`Pagar ${formatMillions(p.clausula)}`} onCancel={() => setPaso(null)}
              lineas={[["Pagas a " + displayName(p.dueno), formatMillions(p.clausula)], ["Saldo ahora", formatMillions(saldo)], ["Saldo después", formatMillions(saldo - p.clausula), saldo - p.clausula < 0 ? "warn" : "ok"], ["Blindado para ti", `${j.config.blindajeHoras} h`]]}
              onOk={() => run(() => clausulazo(j.me, p.id, j), `¡${p.n} es tuyo!`, onClose)} />
          ) : paso === "oferta" ? (
            <Confirmar okLabel={`Ofrecer ${formatMillions(cantOferta)}`} onCancel={() => setPaso(null)}
              lineas={[["Ofreces a " + displayName(p.dueno), formatMillions(cantOferta)], ["Si acepta, tu saldo", formatMillions(saldo - cantOferta), saldo - cantOferta < 0 ? "warn" : "ok"], ["Caduca en", "72 h"]]}
              onOk={() => run(() => ofertar(j.me, p.id, cantOferta, j), "Oferta enviada", () => setPaso(null))} />
          ) : (
            <>
              {enJuego ? <p className="note warn">Jornada en juego: clausulazos cerrados hasta el último partido.</p>
                : blind ? <p className="note">Blindado hasta {formatWhen(p.blindadoHasta)}.</p>
                : <button className="btn ok cta" disabled={saldo < p.clausula} onClick={() => setPaso("clausula")}>{saldo < p.clausula ? `Te faltan ${formatMillions(p.clausula - saldo)}` : `Clausulazo · ${formatMillions(p.clausula)}`}</button>}
              {mia ? (
                <div className="row oferta-mia"><span>Ofreces <M v={mia.cantidad} /></span><button className="btn ghost sm" onClick={() => run(() => cancelarOferta(mia.id), "Oferta retirada")}>Retirar</button></div>
              ) : (
                <div className="oferta-fila">
                  <MoneyInput id="oferta" label={`Oferta a ${displayName(p.dueno)}`} value={oferta} onChange={setOferta} />
                  <button className="btn" onClick={() => setPaso("oferta")} disabled={!cantOferta}>Ofrecer</button>
                </div>
              )}
            </>
          )}
        </div>
      )}
      {p.cedidoA && <p className="note">Cedido a {displayName(p.cedidoA)}: no se puede clausular ni ofertar.</p>}
      <Ficha p={p} valor={p.valor} />
    </Hoja>
  );
}
