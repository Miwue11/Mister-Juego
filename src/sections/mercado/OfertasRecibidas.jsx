// Hoja con las ofertas por tus jugadores en venta: las de la liga (máquina) y las de otros miembros.
import { EnlaceMiembro } from "../../components/VerEquipo.jsx";
import { Icono } from "../../components/Iconos.jsx";
import { horaTanda } from "../../lib/tanda.js";
import { Hoja, Jugador, M } from "../../components/ui.jsx";
import { useAccion } from "../../hooks/useAccion.js";
import { hace } from "./orden.js";
import { RespuestaOferta } from "../../components/RespuestaOferta.jsx";
import { ventaYaAceptada } from "../../../shared/reglas.js";
import { BotonUnaVez } from "../../components/BotonUnaVez.jsx";

// La oferta de un rival: aceptar o rechazar. Aceptada sigue a la vista hasta el cierre; y con otra ya aceptada
// por el mismo jugador, solo se puede rechazar.
function OfertaDeMiembro({ j, o, run }) {
  const aceptada = o.estado === "acordada";
  const otra = !aceptada && ventaYaAceptada(j.me, o.playerId, j.mercado?.items, j.ofertas, o.id);
  return (
    <div className={`oferta-card ${aceptada ? "aceptada" : ""}`}>
      <div><span className="sub"><EnlaceMiembro m={o.de} /> {hace(o.ts)}</span><b className="oferta-cant">{o.cantidad.toLocaleString("es-ES")}</b>
        {aceptada && <small>Aceptada, se completa al cierre</small>}
        {otra && <small>Ya has aceptado otra por él</small>}</div>
      <div className="oferta-acc">
        {aceptada ? <BotonUnaVez className="btn rechaza sm" onClick={() => run(() => j.acc.desacordarOferta(j.me, o, j), "Ya no la aceptas: vuelve a estar pendiente")}>Echarme atrás</BotonUnaVez> : <>
          <BotonUnaVez className="btn rechaza" aria-label="Rechazar" onClick={() => run(() => j.acc.responderOferta(j.me, o, false, j), "Oferta rechazada")}><Icono n="cruz" /></BotonUnaVez>
          <BotonUnaVez className="btn confirma" aria-label="Aceptar" disabled={otra} onClick={() => run(() => j.acc.responderOferta(j.me, o, true, j), "Aceptada: se completa en el cierre del mercado")}><Icono n="check" /></BotonUnaVez>
        </>}
      </div>
    </div>
  );
}

// Ofertas recibidas: las de la liga por tus jugadores en venta y las de otros jugadores.
export function OfertasRecibidas({ j, onClose }) {
  const run = useAccion();
  const deMiembros = j.ofertas.filter(o => (o.estado === "pendiente" || o.estado === "acordada") && o.a === j.me);
  return (
    <Hoja title="Ofertas recibidas" onClose={onClose}>
      {j.misVentas.map(i => {
        const p = { ...j.porId[i.id], id: i.id, valor: j.valorDe(i.id) };
        const o = i.oferta;
        return (
          <div key={i.id} className="oferta-bloque">
            <Jugador p={p} right={<M v={p.valor} />} />
            {!o && <p className="note" style={{ marginLeft: 52 }}>Oferta a las {horaTanda()}</p>}
            {o && (
              <div className={`oferta-card ${o.estado}`}>
                <div><span className="sub">La liga, {hace(o.ts)}</span><b className="oferta-cant">{(o.cantidad).toLocaleString("es-ES")}</b>
                  <small className={o.cantidad >= p.valor ? "ok" : "warn"}>{o.cantidad >= p.valor ? "+" : ""}{(((o.cantidad / p.valor) - 1) * 100).toFixed(1).replace(".", ",")} % sobre su valor</small></div>
                <RespuestaOferta j={j} id={i.id} estado={o.estado} />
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
            <OfertaDeMiembro j={j} o={o} run={run} />
          </div>
        );
      })}
      {!j.misVentas.length && !deMiembros.length && <p className="note">No tienes ofertas.</p>}
    </Hoja>
  );
}
