import { useEffect, useMemo, useState } from "react";
import { Card, Empty } from "../components/Card.jsx";
import { MoneyInput } from "../components/MoneyInput.jsx";
import { horaTanda } from "../lib/tanda.js";
import { BarraSaldo, bloquearFondo, soltarFondo, Confirmar, Dato, Ficha, Hoja, Jugador, M, Miembro } from "../components/ui.jsx";
import { Campo } from "../components/Campo.jsx";
import { HojaCambio } from "./Jornada.jsx";
import { useAccion } from "../hooks/useAccion.js";
import { displayName, formatMillions, formatMoney, formatWhen, parseAmount } from "../lib/format.js";
import { watchCollection } from "../services/store.js";
import { useColeccion } from "../hooks/useColeccion.js";
import { useJuego } from "../state/JuegoProvider.jsx";
import { ARREGLO_PLANTILLA, FORMACIONES, MAX_BANQUILLO, POS, SUBIDA_PCT, costeSubida, devolucionBajada, parseFormacion } from "../../shared/reglas.js";

export function useCesiones() {
  const { codigo } = useJuego();
  const [rows, setRows] = useState([]);
  useEffect(() => (codigo ? watchCollection(`ligas/${codigo}/juegoCesiones`, setRows, () => setRows([])) : undefined), [codigo]);
  return rows;
}

export function Equipo({ goTo }) {
  const j = useJuego();
  if (!j.me) return <Empty>Vincúlate en <button className="btn ghost sm" onClick={() => goTo("liga")}>Liga</button></Empty>;
  if (!j.miEquipo?.inicio) return <Empty>Elige cómo empiezas en el aviso de arriba.</Empty>;
  if (j.miEquipo.pideAleatorio) return (
    <Card title="Sorteando tu plantilla">
      <p className="note">El árbitro sortea tus 15 jugadores en menos de un minuto. Te avisamos cuando estén.</p>
    </Card>
  );
  return <MiEquipo j={j} goTo={goTo} />;
}

// Lo primero al entrar en una liga: elegir cómo empiezas. Solo se elige una vez (la base de datos
// no deja crear el equipo dos veces), así que no se puede cerrar sin decidir.
export function ElegirInicio({ j }) {
  const run = useAccion();
  const [busy, setBusy] = useState(false);
  const [modo, setModo] = useState(null);
  const saldo = formatMillions(j.config.saldoInicial);
  useEffect(() => { bloquearFondo(); return soltarFondo; }, []);
  const go = () => { setBusy(true); run(() => j.acc.empezar(j.me, modo, j), modo === "aleatorio" ? "Plantilla pedida: llega en menos de un minuto" : "¡Equipo creado!", null).finally(() => setBusy(false)); };
  const opciones = [
    { v: "aleatorio", t: "Rellenar el equipo", d: `15 jugadores al azar (2 PT, 4 DF, 6 MC, 3 DL). Su valor se descuenta de los ${saldo} y juegas desde la primera jornada.`, off: !j.pool.length, espera: "Cargando la lista de jugadores…" },
    { v: "vacio", t: "Desde cero", d: `Empiezas con ${saldo} y la plantilla vacía: fichas todo tú en el mercado.` }
  ];
  return (
    <div className="hoja-bg inicio-bg">
      <div className="hoja inicio" role="dialog" aria-modal="true" aria-labelledby="inicio-t">
        <h2 id="inicio-t">Bienvenido a {j.liga?.nombre || "la liga"}</h2>
        <p className="note">Antes de nada, decide cómo empiezas. <b>Solo se elige una vez</b>: después no se puede cambiar.</p>
        <div className="inicio-ops" role="radiogroup">
          {opciones.map(o => (
            <button key={o.v} type="button" role="radio" aria-checked={modo === o.v} disabled={busy || o.off}
              className={`inicio-op ${modo === o.v ? "on" : ""}`} onClick={() => setModo(o.v)}>
              <b>{o.t}</b><span>{o.off && o.espera ? o.espera : o.d}</span>
            </button>
          ))}
        </div>
        <button className="btn ok cta" disabled={!modo || busy} onClick={go}>
          {!modo ? "Elige una opción" : modo === "aleatorio" ? "Rellenar mi equipo" : `Empezar con ${saldo}`}
        </button>
      </div>
    </div>
  );
}

// Una sola vez, para quien pidió plantilla aleatoria antes del arreglo y se quedó con el equipo vacío.
export const puedeReelegir = j => {
  const e = j.miEquipo;
  return !!e && e.inicio === "vacio" && !e.reelegido && !e.pideAleatorio && (e.creado || 0) < ARREGLO_PLANTILLA
    && e.saldo === j.config.saldoInicial && j.plantillaDe(j.me).length === 0;
};

export function Reelegir({ j }) {
  const run = useAccion();
  const [busy, setBusy] = useState(false);
  const saldo = formatMillions(j.config.saldoInicial);
  useEffect(() => { bloquearFondo(); return soltarFondo; }, []);
  const go = aleatorio => { setBusy(true); run(() => j.acc.reelegir(j.me, aleatorio), aleatorio ? "Plantilla pedida: llega en menos de un minuto" : "Sigues desde cero", null).finally(() => setBusy(false)); };
  return (
    <div className="hoja-bg inicio-bg">
      <div className="hoja inicio" role="dialog" aria-modal="true" aria-labelledby="reelegir-t">
        <h2 id="reelegir-t">Arreglo de un fallo</h2>
        <p className="note">Hubo un fallo al rellenar equipos automáticamente y algunos se quedaron vacíos. Ya está arreglado: <b>solo esta vez</b> puedes volver a elegir cómo empiezas.</p>
        <div className="inicio-ops">
          <button type="button" className="inicio-op" disabled={busy || !j.pool.length} onClick={() => go(true)}>
            <b>Rellenar el equipo</b><span>{j.pool.length ? `15 jugadores al azar. Su valor se descuenta de tus ${saldo}.` : "Cargando la lista de jugadores…"}</span>
          </button>
          <button type="button" className="inicio-op" disabled={busy} onClick={() => go(false)}>
            <b>Seguir desde cero</b><span>Te quedas con {saldo} y la plantilla vacía.</span>
          </button>
        </div>
      </div>
    </div>
  );
}

function MiEquipo({ j, goTo }) {
  const run = useAccion();
  const cesiones = useCesiones();
  const plantilla = useMemo(() => j.plantillaDe(j.me).sort((a, b) => a.pos - b.pos || b.valor - a.valor), [j]);
  const guardada = j.miEquipo.alineacion || { formacion: "4-4-2", titulares: [], banquillo: [], capitan: null };
  const [al, setAl] = useState(guardada);
  useEffect(() => setAl(guardada), [JSON.stringify(guardada)]);
  const [sel, setSel] = useState(null);
  const [elegir, setElegir] = useState(null);
  const sucio = JSON.stringify(al) !== JSON.stringify(guardada);
  const ids = new Set(plantilla.map(p => p.id));
  const titulares = (al.titulares || []).filter(id => ids.has(id));
  const banquillo = (al.banquillo || []).filter(id => ids.has(id));
  const need = parseFormacion(al.formacion);
  const porId = Object.fromEntries(plantilla.map(p => [p.id, p]));
  const enVenta = new Set((j.mercado?.items || []).filter(i => i.vendedor === j.me).map(i => i.id));
  const pendientes = cesiones.filter(c => c.estado === "pendiente" && (c.a === j.me || c.de === j.me));
  const ofertas = useColeccion(`ligas/${j.codigo}/juegoOfertas`).filter(o => o.estado === "pendiente" && (o.a === j.me || o.de === j.me));
  const enJuego = j.jornadaJuego?.alineaciones && !j.jornadaJuego.cerrada;
  const fija = enJuego ? j.jornadaJuego.alineaciones[j.me] : null;
  const [comodin, setComodin] = useState(false);
  const puedeComodin = fija && !fija.cero && (j.miEquipo.saldo || 0) >= 0 && (j.miEquipo.cambiosUsados || 0) < j.config.comodines;

  const set = cambios => setAl(a => ({ ...a, ...cambios }));
  const acciones = {
    titular: id => {
      const p = porId[id];
      const enLinea = titulares.filter(x => porId[x]?.pos === p.pos).length;
      if (enLinea >= need[p.pos]) return;
      set({ titulares: [...titulares, id], banquillo: banquillo.filter(x => x !== id) });
    },
    suplente: id => banquillo.length < MAX_BANQUILLO && set({ banquillo: [...banquillo.filter(x => x !== id), id], titulares: titulares.filter(x => x !== id), capitan: al.capitan === id ? null : al.capitan }),
    fuera: id => set({ titulares: titulares.filter(x => x !== id), banquillo: banquillo.filter(x => x !== id), capitan: al.capitan === id ? null : al.capitan }),
    capitan: id => set({ capitan: id })
  };
  const fila = (p, extra) => (
    <Jugador key={p.id} p={p} onClick={() => setSel(p.id)}
      sub={<>{al.capitan === p.id && j.config.capitan && <span className="cap">C</span>}{enVenta.has(p.id) && <span className="tag a">En venta</span>}{p.cedidoA && <span className="tag">Cedido a {displayName(p.cedidoA)}</span>}{p.cedidoPor && <span className="tag v">Cedido</span>}{extra}</>}
      right={<><M v={p.valor} /><span className="sub">Cl. {formatMillions(p.clausula)}</span></>} />
  );
  const resto = plantilla.filter(p => fija ? !fija.titulares.includes(p.id) && !fija.banquillo.includes(p.id) : !titulares.includes(p.id) && !banquillo.includes(p.id));

  return (
    <>
      <div className="datos">
        <Dato k="Saldo" v={formatMillions(j.miEquipo.saldo)} cls={j.miEquipo.saldo < 0 ? "bad" : ""} />
        <Dato k="Valor" v={formatMillions(j.valorPlantilla(j.me))} />
        <Dato k="Jugadores" v={`${plantilla.filter(p => !p.cedidoPor).length}/${j.config.maxPlantilla}`} />
      </div>
      {j.miEquipo.saldo < 0 && <p className="note err">En negativo: ponte en positivo 1 h antes del primer partido o puntuarás 0.</p>}
      {!fija && titulares.filter(id => porId[id]?.les).map(id => (
        <div key={id} className="aviso-accion les">
          <span><b>{porId[id].n}</b> está lesionado ({porId[id].les}) y es titular.</span>
          <div className="btns"><button className="btn sm" onClick={() => setSel(id)}>Cambiarlo</button></div>
        </div>
      ))}

      {pendientes.map(c => <Cesion key={c.id} c={c} j={j} run={run} />)}
      {ofertas.length > 0 && (
        <Card title="Ofertas">
          {ofertas.map(o => (
            <div key={o.id}>
              <Jugador p={{ ...j.porId[o.playerId], id: o.playerId }} sub={<>{o.a === j.me ? "De" : "A"} <Miembro m={o.a === j.me ? o.de : o.a} /></>} right={<M v={o.cantidad} />} />
              <div className="btns" style={{ marginTop: 0, marginBottom: 8 }}>
                {o.a === j.me ? <>
                  <button className="btn ok sm" onClick={() => run(() => j.acc.responderOferta(j.me, o, true, j), "Vendido")}>Aceptar</button>
                  <button className="btn bad sm" onClick={() => run(() => j.acc.responderOferta(j.me, o, false, j), "Oferta rechazada")}>Rechazar</button>
                </> : <button className="btn ghost sm" onClick={() => run(() => j.acc.cancelarOferta(o.id), "Oferta retirada")}>Retirar</button>}
              </div>
            </div>
          ))}
        </Card>
      )}

      {!fija && (() => {
        const faltan = [1, 2, 3, 4].map(ps => [ps, need[ps] - plantilla.filter(x => x.pos === ps && !x.cedidoA).length]).filter(([, n]) => n > 0);
        return faltan.length > 0 && (
          <div className="aviso-accion">
            <span>Te faltan {faltan.map(([ps, n]) => `${n} ${POS[ps]}`).join(", ")} para tu {al.formacion}: cada hueco resta 4.</span>
            <div className="btns">{faltan.map(([ps]) => <button key={ps} className="btn sm" onClick={() => goTo("mercado", { pos: ps })}>Ver {POS[ps]} en el mercado</button>)}</div>
          </div>
        );
      })()}
      <Card className="lineas">
        <div className="row">
          <h2>Alineación</h2>
          <select className="auto" disabled={!!fija} value={fija ? fija.formacion : al.formacion} onChange={e => {
            const n2 = parseFormacion(e.target.value), cuenta = {};
            const quedan = titulares.filter(id => { const ps = porId[id]?.pos; cuenta[ps] = (cuenta[ps] || 0) + 1; return cuenta[ps] <= n2[ps]; });
            set({ formacion: e.target.value, titulares: quedan, capitan: quedan.includes(al.capitan) ? al.capitan : null });
          }} aria-label="Formación">
            {FORMACIONES.map(f => <option key={f}>{f}</option>)}
          </select>
        </div>
        {fija ? (
          <>
            <p className="note warn">Jornada {j.jornadaJuego.numero} en juego: alineación bloqueada.{fija.cero ? " Empezaste en negativo: puntúas 0." : ""}</p>
            <Campo formacion={fija.formacion} titulares={fija.titulares.filter(id => porId[id])} porId={porId} capitan={fija.capitan} conCapitan={j.config.capitan}
              onHueco={() => {}} onJugador={id => setSel(id)} soloVer />
            <div className="btns">
              {puedeComodin ? <button className="btn" onClick={() => setComodin(true)}>Usar comodín (1 por temporada)</button>
                : <span className="note">{(j.miEquipo.cambiosUsados || 0) >= j.config.comodines ? (j.config.comodines ? "Ya usaste tus comodines de la temporada." : "Esta liga no tiene comodín.") : "En negativo no puedes usar el comodín."}</span>}
            </div>
          </>
        ) : (
          <Campo formacion={al.formacion} titulares={titulares} porId={porId} capitan={al.capitan} conCapitan={j.config.capitan}
            onHueco={pos => setElegir(pos)} onJugador={id => setSel(id)} />
        )}
        {j.config.suplentes ? <>
          <h3><span>Banquillo</span><span>{(fija ? fija.banquillo : banquillo).filter(id => porId[id]).length}/{MAX_BANQUILLO}</span></h3>
          {(fija ? fija.banquillo : banquillo).filter(id => porId[id]).map(id => fila(porId[id]))}
          {resto.length > 0 && <h3><span>Fuera</span><span>{resto.length}</span></h3>}
          {resto.map(p => fila(p))}
        </> : <>
          <h3><span>Reservas</span><span>{plantilla.length - (fija ? fija.titulares : titulares).length}</span></h3>
          <p className="note">En esta liga no hay suplentes automáticos: solo puntúa el once. Si un titular no juega, solo puedes cambiarlo con el comodín de la temporada.</p>
          {[...(fija ? fija.banquillo : banquillo).filter(id => porId[id]).map(id => porId[id]), ...resto].map(p => fila(p))}
        </>}
        {sucio && !fija && <div className="btns guardar-fijo"><button className="btn ok cta" onClick={() => { const antes = guardada; run(() => j.acc.guardarAlineacion(j.me, { ...al, titulares, banquillo }, plantilla), "Alineación guardada", null, () => j.acc.guardarAlineacion(j.me, antes, plantilla)); }}>Guardar alineación</button><button className="btn ghost" onClick={() => setAl(guardada)}>Deshacer</button></div>}
      </Card>

      {j.misPujas.length > 0 && (
        <Card title="Mis pujas">
          {j.misPujas.map(p => <Jugador key={p.playerId} p={{ ...j.porId[p.playerId], id: p.playerId }} right={<M v={p.cantidad} />} />)}
        </Card>
      )}

      {elegir && (
        <Hoja title={`Elegir ${POS[elegir]}`} onClose={() => setElegir(null)}>
          {plantilla.filter(p => p.pos === elegir && !titulares.includes(p.id) && !p.cedidoA).map(p => (
            <Jugador key={p.id} p={p} right={<M v={p.valor} />} onClick={() => { acciones.titular(p.id); setElegir(null); }} />
          ))}
          {!plantilla.some(p => p.pos === elegir && !titulares.includes(p.id) && !p.cedidoA) && <p className="note">No tienes más {POS[elegir]}. Busca en el mercado.</p>}
        </Hoja>
      )}
      {sel && porId[sel] && <HojaJugador j={j} p={porId[sel]} al={{ ...al, titulares, banquillo }} need={need} enVenta={enVenta.has(sel)} acciones={acciones} bloqueada={!!fija} onClose={() => setSel(null)} />}
      {comodin && fija && <HojaCambio j={j} al={fija} onClose={() => setComodin(false)} />}
      <BarraSaldo />
    </>
  );
}

function Cesion({ c, j, run }) {
  const p = { ...j.porId[c.playerId], id: c.playerId };
  const mia = c.a === j.me;
  return (
    <Card title={mia ? "Te ofrecen una cesión" : "Cesión ofrecida"}>
      <Jugador p={p} sub={<><Miembro m={mia ? c.de : c.a} /> {c.dias} días</>} right={<M v={c.precio} />} />
      {mia && <div className="btns">
        <button className="btn ok" onClick={() => run(() => j.acc.responderCesion(j.me, c, true, j), "Cesión aceptada")}>Aceptar</button>
        <button className="btn bad" onClick={() => run(() => j.acc.responderCesion(j.me, c, false, j), "Cesión rechazada")}>Rechazar</button>
      </div>}
    </Card>
  );
}

// Ficha de tu jugador: tres pestañas (Alinear · Cláusula · Vender) para no mostrar 9 botones a la vez.
function HojaJugador({ j, p, al, need, enVenta, acciones, bloqueada, onClose }) {
  const run = useAccion();
  const [pest, setPest] = useState("alinear");
  const [confirma, setConfirma] = useState(false);
  const titular = al.titulares.includes(p.id), suplente = al.banquillo.includes(p.id);
  const lineaLlena = al.titulares.filter(id => j.plantillaDe(j.me).find(x => x.id === id)?.pos === p.pos).length >= need[p.pos];
  const propio = p.dueno === j.me && !p.cedidoA;
  const venta = Math.round(p.valor * j.config.ventaPct / 100);
  const saldo = j.miEquipo.saldo || 0;
  const paso = Math.round(SUBIDA_PCT * p.clausulaBase);
  const escalera = Array.from({ length: 4 }, (_, k) => {
    const n = (p.subidas || 0) + k;
    return { n: n + 1, clausula: p.clausula + paso * (k + 1), coste: costeSubida(p.clausulaBase, n) };
  });
  let acumulado = 0;
  const hecho = fn => () => { fn(); onClose(); };
  return (
    <Hoja title={p.n} onClose={onClose}>
      {p.cedidoA ? <p className="note">Cedido a {displayName(p.cedidoA)} hasta {formatWhen(p.cesion?.hasta)}.</p> : (
        <>
          <div className="seg seg3" role="tablist">
            {[["alinear", "Alinear"], ["clausula", "Cláusula"], ["vender", "Vender"]].filter(([k]) => k === "alinear" || propio).map(([k, l]) => (
              <button key={k} role="tab" aria-selected={pest === k} className={pest === k ? "on" : ""} onClick={() => { setPest(k); setConfirma(false); }}>{l}</button>
            ))}
          </div>
          {pest === "alinear" && (bloqueada ? <p className="note">Alineación bloqueada hasta que acabe la jornada.</p> : (
            <div className="btns">
              {!titular && <button className="btn ok" disabled={lineaLlena} onClick={hecho(() => acciones.titular(p.id))}>{lineaLlena ? `${POS[p.pos]} completo` : "Titular"}</button>}
              {!suplente && j.config.suplentes && <button className="btn ghost" onClick={hecho(() => acciones.suplente(p.id))}>Banquillo</button>}
              {titular && j.config.capitan && al.capitan !== p.id && <button className="btn ghost" onClick={hecho(() => acciones.capitan(p.id))}>Capitán</button>}
              {(titular || suplente) && <button className="btn ghost" onClick={hecho(() => acciones.fuera(p.id))}>Quitar</button>}
              {p.cedidoPor && <p className="note">Cedido por {displayName(p.cedidoPor)} hasta {formatWhen(p.cesion?.hasta)}.</p>}
            </div>
          ))}
          {pest === "clausula" && propio && (
            <>
              <div className="cifras">
                <div><span className="k">Cláusula</span><b>{formatMillions(p.clausula)}</b></div>
                <div><span className="k">Invertido</span><b>{formatMillions(p.invertido || 0)}</b></div>
                <div><span className="k">Subidas</span><b>{p.subidas || 0}</b></div>
              </div>
              <div className="escalera" aria-label="Próximas subidas">
                {escalera.map((e, k) => {
                  acumulado += e.coste;
                  return (
                    <div key={e.n} className={`esc ${k === 0 ? "sig" : ""} ${acumulado > saldo ? "no" : ""}`}>
                      <span className="k">Subida {e.n}</span><b>{formatMillions(e.clausula)}</b><small>cuesta {formatMillions(e.coste)}</small>
                    </div>
                  );
                })}
              </div>
              <div className="btns">
                <button className="btn ok cta" disabled={saldo < escalera[0].coste} onClick={() => run(() => j.acc.subirClausula(j.me, p.id, j), "Cláusula subida", null, () => j.acc.bajarClausula(j.me, p.id, j))}>
                  Subir a {formatMillions(escalera[0].clausula)} · {formatMillions(escalera[0].coste)}
                </button>
                {p.subidas > 0 && <button className="btn ghost" onClick={() => run(() => j.acc.bajarClausula(j.me, p.id, j), "Cláusula bajada")}>Bajar (recuperas {formatMillions(devolucionBajada(p.clausulaBase, p.subidas))})</button>}
              </div>
              <p className="note">Cada subida cuesta el doble que la anterior. Bajar devuelve la mitad.</p>
            </>
          )}
          {pest === "vender" && propio && (confirma ? (
            <Confirmar peligro okLabel={`Vender por ${formatMillions(venta)}`} onCancel={() => setConfirma(false)}
              lineas={[["Recibes", formatMillions(venta)], ["Saldo ahora", formatMillions(saldo)], ["Saldo después", formatMillions(saldo + venta), "ok"], ["Pierdes", `${formatMillions(p.valor - venta)} (${100 - j.config.ventaPct} %)`, "warn"]]}
              onOk={() => run(() => j.acc.ventaInmediata(j.me, p.id, j), v => `Vendido por ${formatMillions(v)}`, onClose)} />
          ) : (
            <>
              {enVenta && (() => {
                const o = j.misVentas.find(i => i.id === p.id)?.oferta;
                if (!o) return <p className="note">En el mercado. La liga te hará una oferta a las {horaTanda()}.</p>;
                return (
                  <div className={`oferta-card ${o.estado}`} style={{ marginLeft: 0 }}>
                    <div><span className="sub">Oferta de la liga</span><b className="oferta-cant">{o.cantidad.toLocaleString("es-ES")}</b>
                      <small>{o.estado === "aceptada" ? `Aceptada · cobras a las ${j.config.cierreHora}:00 si nadie puja más` : o.estado === "rechazada" ? `Rechazada · nueva oferta a las ${horaTanda()}` : `${o.cantidad >= p.valor ? "+" : ""}${(((o.cantidad / p.valor) - 1) * 100).toFixed(1).replace(".", ",")} % sobre su valor`}</small></div>
                    {o.estado === "pendiente" && (
                      <div className="oferta-acc">
                        <button className="btn ghost" aria-label="Rechazar" onClick={() => run(() => j.acc.responderOfertaMaquina(j.me, p.id, false), "Oferta rechazada")}>✕</button>
                        <button className="btn ok" aria-label="Aceptar" onClick={() => run(() => j.acc.responderOfertaMaquina(j.me, p.id, true), `Aceptada: se cobra a las ${j.config.cierreHora}:00`)}>✓</button>
                      </div>
                    )}
                  </div>
                );
              })()}
              <div className="btns">
                {enVenta ? <button className="btn ghost" onClick={() => run(() => j.acc.quitarDeVenta(j.me, p.id), "Quitado del mercado", null, () => j.acc.ponerEnVenta(j.me, p.id, j))}>Quitar del mercado</button>
                  : <button className="btn ok" onClick={() => run(() => j.acc.ponerEnVenta(j.me, p.id, j), "Puesto en el mercado", onClose, () => j.acc.quitarDeVenta(j.me, p.id))}>Poner en el mercado</button>}
                {j.config.ventaInmediata && <button className="btn bad" onClick={() => setConfirma(true)}>Vender ya · {formatMillions(venta)}</button>}
              </div>
              <h3 className="note">Ceder</h3>
              <FormCesion j={j} p={p} onDone={onClose} />
            </>
          ))}
        </>
      )}
      <Ficha p={p} valor={p.valor} />
    </Hoja>
  );
}

function FormCesion({ j, p, onDone }) {
  const run = useAccion();
  const otros = j.miembros.filter(m => m !== j.me && j.equipos[m]?.inicio);
  const [a, setA] = useState(otros[0] || "");
  const [dias, setDias] = useState(7);
  const [precio, setPrecio] = useState(formatMoney(Math.round(p.valor * 0.05)));
  if (!otros.length) return <p className="note">No hay rivales con equipo.</p>;
  return (
    <div className="grid2">
      <div><label>A</label><select value={a} onChange={e => setA(e.target.value)}>{otros.map(m => <option key={m} value={m}>{displayName(m)}</option>)}</select></div>
      <div><label>Días</label><select value={dias} onChange={e => setDias(+e.target.value)}>{[3, 7, 14, 28].map(d => <option key={d} value={d}>{d}</option>)}</select></div>
      <MoneyInput id="precio" label="Precio" value={precio} onChange={setPrecio} />
      <div className="btns end"><button className="btn ok" onClick={() => run(() => j.acc.ofrecerCesion(j.me, p.id, a, dias, parseAmount(precio)), "Cesión ofrecida", onDone)}>Ofrecer</button></div>
    </div>
  );
}
