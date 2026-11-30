import { useEffect, useMemo, useState } from "react";
import { Card, Empty } from "../components/Card.jsx";
import { MoneyInput } from "../components/MoneyInput.jsx";
import { Dato, Ficha, Hoja, Jugador, M, Miembro } from "../components/ui.jsx";
import { Campo } from "../components/Campo.jsx";
import { HojaCambio } from "./Jornada.jsx";
import { useAccion } from "../hooks/useAccion.js";
import { displayName, formatMillions, formatMoney, formatWhen, parseAmount } from "../lib/format.js";
import {
  bajarClausula, cancelarOferta, empezar, responderOferta, guardarAlineacion, ofrecerCesion, ponerEnVenta, quitarDeVenta, responderCesion, subirClausula, ventaInmediata
} from "../services/acciones.js";
import { watchCollection } from "../services/store.js";
import { useColeccion } from "../hooks/useColeccion.js";
import { useJuego } from "../state/JuegoProvider.jsx";
import { FORMACIONES, MAX_BANQUILLO, MIEMBROS, POS, SUBIDA_PCT, costeSubida, devolucionBajada, parseFormacion } from "../../shared/reglas.js";

export function useCesiones() {
  const [rows, setRows] = useState([]);
  useEffect(() => watchCollection("juegoCesiones", setRows, () => setRows([])), []);
  return rows;
}

export function Equipo({ goTo }) {
  const j = useJuego();
  if (!j.me) return <Empty>Vincúlate en <button className="btn ghost sm" onClick={() => goTo("liga")}>Liga</button></Empty>;
  if (!j.miEquipo?.inicio) return <Empezar j={j} />;
  return <MiEquipo j={j} />;
}

function Empezar({ j }) {
  const run = useAccion();
  const [busy, setBusy] = useState(false);
  const go = modo => { setBusy(true); run(() => empezar(j.me, modo, j), "¡Equipo creado!", null).finally(() => setBusy(false)); };
  return (
    <>
      <Card title="Plantilla vacía">
        <p className="note">Empiezas con {formatMillions(j.config.saldoInicial)} y fichas todo en el mercado.</p>
        <div className="btns"><button className="btn ok" disabled={busy} onClick={() => go("vacio")}>Empezar vacío</button></div>
      </Card>
      <Card title="Plantilla aleatoria">
        <p className="note">15 jugadores al azar (2 PT, 4 DF, 6 MC, 3 DL). Su valor se descuenta de los {formatMillions(j.config.saldoInicial)}.</p>
        <div className="btns"><button className="btn" disabled={busy || !j.pool.length} onClick={() => go("aleatorio")}>Empezar aleatorio</button></div>
      </Card>
    </>
  );
}

function MiEquipo({ j }) {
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
  const ofertas = useColeccion("juegoOfertas").filter(o => o.estado === "pendiente" && (o.a === j.me || o.de === j.me));
  const enJuego = j.jornadaJuego?.alineaciones && !j.jornadaJuego.cerrada;
  const fija = enJuego ? j.jornadaJuego.alineaciones[j.me] : null;
  const [comodin, setComodin] = useState(false);
  const puedeComodin = fija && !fija.cero && (j.miEquipo.saldo || 0) >= 0 && (j.miEquipo.cambiosUsados || 0) < 1;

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

      {pendientes.map(c => <Cesion key={c.id} c={c} j={j} run={run} />)}
      {ofertas.length > 0 && (
        <Card title="Ofertas">
          {ofertas.map(o => (
            <div key={o.id}>
              <Jugador p={{ ...j.porId[o.playerId], id: o.playerId }} sub={<>{o.a === j.me ? "De" : "A"} <Miembro m={o.a === j.me ? o.de : o.a} /></>} right={<M v={o.cantidad} />} />
              <div className="btns" style={{ marginTop: 0, marginBottom: 8 }}>
                {o.a === j.me ? <>
                  <button className="btn ok sm" onClick={() => run(() => responderOferta(j.me, o, true, j), "Vendido")}>Aceptar</button>
                  <button className="btn bad sm" onClick={() => run(() => responderOferta(j.me, o, false, j), "Oferta rechazada")}>Rechazar</button>
                </> : <button className="btn ghost sm" onClick={() => run(() => cancelarOferta(o.id), "Oferta retirada")}>Retirar</button>}
              </div>
            </div>
          ))}
        </Card>
      )}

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
                : <span className="note">{(j.miEquipo.cambiosUsados || 0) >= 1 ? "Ya usaste tu comodín de la temporada." : "En negativo no puedes usar el comodín."}</span>}
            </div>
          </>
        ) : (
          <Campo formacion={al.formacion} titulares={titulares} porId={porId} capitan={al.capitan} conCapitan={j.config.capitan}
            onHueco={pos => setElegir(pos)} onJugador={id => setSel(id)} />
        )}
        <h3><span>Banquillo</span><span>{(fija ? fija.banquillo : banquillo).filter(id => porId[id]).length}/{MAX_BANQUILLO}</span></h3>
        {(fija ? fija.banquillo : banquillo).filter(id => porId[id]).map(id => fila(porId[id]))}
        {resto.length > 0 && <h3><span>Fuera</span><span>{resto.length}</span></h3>}
        {resto.map(p => fila(p))}
        {sucio && !fija && <div className="btns"><button className="btn ok" onClick={() => run(() => guardarAlineacion(j.me, { ...al, titulares, banquillo }, plantilla), "Alineación guardada")}>Guardar alineación</button><button className="btn ghost" onClick={() => setAl(guardada)}>Deshacer</button></div>}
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
        <button className="btn ok" onClick={() => run(() => responderCesion(j.me, c, true, j), "Cesión aceptada")}>Aceptar</button>
        <button className="btn bad" onClick={() => run(() => responderCesion(j.me, c, false, j), "Cesión rechazada")}>Rechazar</button>
      </div>}
    </Card>
  );
}

function HojaJugador({ j, p, al, need, enVenta, acciones, bloqueada, onClose }) {
  const run = useAccion();
  const [confirma, setConfirma] = useState(false);
  const [ceder, setCeder] = useState(false);
  const titular = al.titulares.includes(p.id), suplente = al.banquillo.includes(p.id);
  const lineaLlena = al.titulares.filter(id => j.plantillaDe(j.me).find(x => x.id === id)?.pos === p.pos).length >= need[p.pos];
  const propio = p.dueno === j.me && !p.cedidoA;
  const sube = costeSubida(p.clausulaBase, p.subidas || 0);
  const venta = Math.round(p.valor * j.config.ventaPct / 100);
  return (
    <Hoja title={p.n} onClose={onClose}>
      <Ficha p={p} valor={p.valor} />
      <div className="datos">
        <Dato k="Cláusula" v={formatMillions(p.clausula)} />
        <Dato k="Pagaste" v={formatMillions(p.compra)} />
        <Dato k="Subidas" v={p.subidas || 0} />
      </div>
      {(p.blindadoHasta || 0) > Date.now() && <p className="note">Blindado hasta {formatWhen(p.blindadoHasta)}</p>}
      {p.cedidoPor && <p className="note">Cedido por {displayName(p.cedidoPor)} hasta {formatWhen(p.cesion?.hasta)}</p>}
      {p.cedidoA ? <p className="note">Cedido a {displayName(p.cedidoA)} hasta {formatWhen(p.cesion?.hasta)}</p> : bloqueada ? <p className="note">Alineación bloqueada hasta que acabe la jornada.</p> : (
        <div className="btns">
          {!titular && <button className="btn" disabled={lineaLlena} onClick={() => { acciones.titular(p.id); onClose(); }}>{lineaLlena ? `${["", "PT", "DF", "MC", "DL"][p.pos]} completo` : "Titular"}</button>}
          {!suplente && <button className="btn ghost" onClick={() => { acciones.suplente(p.id); onClose(); }}>Banquillo</button>}
          {(titular || suplente) && <button className="btn ghost" onClick={() => { acciones.fuera(p.id); onClose(); }}>Quitar</button>}
          {titular && j.config.capitan && al.capitan !== p.id && <button className="btn ghost" onClick={() => { acciones.capitan(p.id); onClose(); }}>Capitán</button>}
        </div>
      )}
      {propio && (
        <>
          <h3 className="note">Cláusula</h3>
          <div className="btns">
            <button className="btn" disabled={(j.miEquipo.saldo || 0) < sube} onClick={() => run(() => subirClausula(j.me, p.id, j), "Cláusula subida")}>
              +{formatMillions(Math.round(SUBIDA_PCT * p.clausulaBase))} por {formatMillions(sube)}
            </button>
            {p.subidas > 0 && <button className="btn ghost" onClick={() => run(() => bajarClausula(j.me, p.id, j), "Cláusula bajada")}>Bajar (+{formatMillions(devolucionBajada(p.clausulaBase, p.subidas))})</button>}
          </div>
          <h3 className="note">Venta</h3>
          <div className="btns">
            {enVenta ? <button className="btn ghost" onClick={() => run(() => quitarDeVenta(j.me, p.id), "Quitado del mercado")}>Quitar del mercado</button>
              : <button className="btn ghost" onClick={() => run(() => ponerEnVenta(j.me, p.id), "Puesto en el mercado", onClose)}>Poner en el mercado</button>}
            {j.config.ventaInmediata && (!confirma
              ? <button className="btn bad" onClick={() => setConfirma(true)}>Vender ya ({formatMillions(venta)})</button>
              : <button className="btn bad" onClick={() => run(() => ventaInmediata(j.me, p.id, j), v => `Vendido por ${formatMillions(v)}`, onClose)}>Confirmar venta</button>)}
            <button className="btn ghost" onClick={() => setCeder(c => !c)}>Ceder</button>
          </div>
          {ceder && <FormCesion j={j} p={p} onDone={onClose} />}
        </>
      )}
    </Hoja>
  );
}

function FormCesion({ j, p, onDone }) {
  const run = useAccion();
  const otros = MIEMBROS.filter(m => m !== j.me && j.equipos[m]?.inicio);
  const [a, setA] = useState(otros[0] || "");
  const [dias, setDias] = useState(7);
  const [precio, setPrecio] = useState(formatMoney(Math.round(p.valor * 0.05)));
  if (!otros.length) return <p className="note">No hay rivales con equipo.</p>;
  return (
    <div className="grid2">
      <div><label>A</label><select value={a} onChange={e => setA(e.target.value)}>{otros.map(m => <option key={m} value={m}>{displayName(m)}</option>)}</select></div>
      <div><label>Días</label><select value={dias} onChange={e => setDias(+e.target.value)}>{[3, 7, 14, 28].map(d => <option key={d} value={d}>{d}</option>)}</select></div>
      <MoneyInput id="precio" label="Precio" value={precio} onChange={setPrecio} />
      <div className="btns end"><button className="btn ok" onClick={() => run(() => ofrecerCesion(j.me, p.id, a, dias, parseAmount(precio)), "Cesión ofrecida", onDone)}>Ofrecer</button></div>
    </div>
  );
}
