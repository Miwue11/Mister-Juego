// Gestión de un jugador de tu plantilla (se abre desde su pantalla): Vender, Ceder y Cláusula.
// Alinearlo se hace tocándolo en el campo (cambios por puesto).
import { Icono } from "../../components/Iconos.jsx";
import { useState } from "react";
import { Confirmar, Hoja } from "../../components/ui.jsx";
import { useAccion } from "../../hooks/useAccion.js";
import { horaTanda } from "../../lib/tanda.js";
import { displayName, formatMillions, formatWhen } from "../../lib/format.js";
import { FormCesion } from "./FormCesion.jsx";
import { ClausulaSlider } from "./ClausulaSlider.jsx";

// Tres pestañas (Vender · Ceder · Cláusula) para no mostrar muchos botones a la vez.
export function HojaJugador({ j, p, pestana = "vender", enVenta, onClose }) {
  const run = useAccion();
  const [pest, setPest] = useState(pestana);
  const [confirma, setConfirma] = useState(false);
  const propio = p.dueno === j.me && !p.cedidoA;
  const venta = Math.round(p.valor * j.config.ventaPct / 100);
  const saldo = j.miEquipo.saldo || 0;
  return (
    <Hoja title={p.n} onClose={onClose}>
      {p.cedidoA ? <p className="note">Cedido a {displayName(p.cedidoA)} hasta {formatWhen(p.cesion?.hasta)}.</p> : (
        <>
          <div className="seg seg3" role="tablist">
            {[["vender", "Vender"], ["ceder", "Ceder"], ["clausula", "Cláusula"]].filter(() => propio).map(([k, l]) => (
              <button key={k} role="tab" aria-selected={pest === k} className={pest === k ? "on" : ""} onClick={() => { setPest(k); setConfirma(false); }}>{l}</button>
            ))}
          </div>
          {pest === "clausula" && propio && <ClausulaSlider j={j} p={p} onDone={onClose} />}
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
                      <small>{o.estado === "aceptada" ? `Aceptada, cobras a las ${j.config.cierreHora}:00 si nadie puja más` : o.estado === "rechazada" ? `Rechazada · nueva oferta a las ${horaTanda()}` : `${o.cantidad >= p.valor ? "+" : ""}${(((o.cantidad / p.valor) - 1) * 100).toFixed(1).replace(".", ",")} % sobre su valor`}</small></div>
                    {o.estado === "pendiente" && (
                      <div className="oferta-acc">
                        <button className="btn ghost" aria-label="Rechazar" onClick={() => run(() => j.acc.responderOfertaMaquina(j.me, p.id, false), "Oferta rechazada")}><Icono n="cruz" /></button>
                        <button className="btn ok" aria-label="Aceptar" onClick={() => run(() => j.acc.responderOfertaMaquina(j.me, p.id, true), `Aceptada: se cobra a las ${j.config.cierreHora}:00`)}><Icono n="check" /></button>
                      </div>
                    )}
                  </div>
                );
              })()}
              <div className="btns">
                {enVenta ? <button className="btn ghost" onClick={() => run(() => j.acc.quitarDeVenta(j.me, p.id), "Quitado del mercado", null, () => j.acc.ponerEnVenta(j.me, p.id, j))}>Quitar del mercado</button>
                  : <button className="btn ok" onClick={() => run(() => j.acc.ponerEnVenta(j.me, p.id, j), "Puesto en el mercado", onClose, () => j.acc.quitarDeVenta(j.me, p.id))}>Poner en el mercado</button>}
                {j.config.ventaInmediata && <button className="btn bad" onClick={() => setConfirma(true)}>Vender ya por {formatMillions(venta)}</button>}
              </div>
            </>
          ))}
          {pest === "ceder" && propio && <FormCesion j={j} p={p} onDone={onClose} />}
        </>
      )}
    </Hoja>
  );
}
