// Hoja con las ofertas por tus jugadores en venta: las de la liga (máquina) y las de otros miembros.
import { Icono } from "../../components/Iconos.jsx";
import { horaTanda } from "../../lib/tanda.js";
import { Hoja, Jugador, M, Miembro } from "../../components/ui.jsx";
import { useAccion } from "../../hooks/useAccion.js";
import { hace } from "./orden.js";

// Ofertas recibidas: las de la liga por tus jugadores en venta y las de otros jugadores.
export function OfertasRecibidas({ j, onClose }) {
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
            {!o && <p className="note" style={{ marginLeft: 52 }}>Oferta a las {horaTanda()}</p>}
            {o && (
              <div className={`oferta-card ${o.estado}`}>
                <div><span className="sub">La liga, {hace(o.ts)}</span><b className="oferta-cant">{(o.cantidad).toLocaleString("es-ES")}</b>
                  <small className={o.cantidad >= p.valor ? "ok" : "warn"}>{o.cantidad >= p.valor ? "+" : ""}{(((o.cantidad / p.valor) - 1) * 100).toFixed(1).replace(".", ",")} % sobre su valor</small></div>
                {o.estado === "pendiente" ? (
                  <div className="oferta-acc">
                    <button className="btn ghost" aria-label="Rechazar" onClick={() => run(() => j.acc.responderOfertaMaquina(j.me, i.id, false), "Oferta rechazada")}><Icono n="cruz" /></button>
                    <button className="btn ok" aria-label="Aceptar" onClick={() => run(() => j.acc.responderOfertaMaquina(j.me, i.id, true), `Aceptada: se cobra a las ${j.config.cierreHora}:00`, null, () => j.acc.responderOfertaMaquina(j.me, i.id, false))}><Icono n="check" /></button>
                  </div>
                ) : <span className={`tag ${o.estado === "aceptada" ? "v" : ""}`}>{o.estado === "aceptada" ? `Aceptada, cobras a las ${j.config.cierreHora}:00` : `Rechazada · nueva oferta a las ${horaTanda()}`}</span>}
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
                <button className="btn ghost" aria-label="Rechazar" onClick={() => run(() => j.acc.responderOferta(j.me, o, false, j), "Oferta rechazada")}><Icono n="cruz" /></button>
                <button className="btn ok" aria-label="Aceptar" onClick={() => run(() => j.acc.responderOferta(j.me, o, true, j), "Vendido")}><Icono n="check" /></button>
              </div>
            </div>
          </div>
        );
      })}
      {!j.misVentas.length && !deMiembros.length && <p className="note">No tienes ofertas.</p>}
      <p className="note">Ofertas de la liga a las 5:00 y a las 17:00. Se cobran al cierre de las {j.config.cierreHora}:00.</p>
    </Hoja>
  );
}
