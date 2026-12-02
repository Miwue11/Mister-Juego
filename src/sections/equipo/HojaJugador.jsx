// Ficha de un jugador de tu plantilla con tres pestañas: Alinear, Cláusula y Vender (y ceder).
import { useState } from "react";
import { Confirmar, Ficha, Hoja } from "../../components/ui.jsx";
import { useAccion } from "../../hooks/useAccion.js";
import { horaTanda } from "../../lib/tanda.js";
import { displayName, formatMillions, formatWhen } from "../../lib/format.js";
import { POS, SUBIDA_PCT, costeSubida, devolucionBajada } from "../../../shared/reglas.js";
import { FormCesion } from "./FormCesion.jsx";

// Ficha de tu jugador: tres pestañas (Alinear · Cláusula · Vender) para no mostrar 9 botones a la vez.
export function HojaJugador({ j, p, al, need, enVenta, acciones, bloqueada, onClose }) {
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
