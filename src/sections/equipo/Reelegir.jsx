// Volver a elegir cómo empiezas mientras la liga aún no ha arrancado.
import { useEffect, useRef, useState } from "react";
import { useVentana } from "../../hooks/useVentana.js";
import { bloquearFondo, soltarFondo } from "../../components/ui.jsx";
import { useAccion } from "../../hooks/useAccion.js";
import { formatMillions } from "../../lib/format.js";
import { ARREGLO_PLANTILLA } from "../../../shared/reglas.js";

// Una sola vez, para quien pidió plantilla aleatoria antes del arreglo y se quedó con el equipo vacío.
export const puedeReelegir = j => {
  const e = j.miEquipo;
  return !!e && e.inicio === "vacio" && !e.reelegido && !e.pideAleatorio && (e.creado || 0) < ARREGLO_PLANTILLA
    && e.saldo === j.config.saldoInicial && j.plantillaDe(j.me).length === 0;
};

// Aviso del arreglo: volver a elegir cómo empiezas (una sola vez).
export function Reelegir({ j }) {
  const run = useAccion();
  const [busy, setBusy] = useState(false);
  const saldo = formatMillions(j.config.saldoInicial);
  useEffect(() => { bloquearFondo(); return soltarFondo; }, []);
  const ventana = useRef(null);
  useVentana(ventana);
  const go = aleatorio => { setBusy(true); run(() => j.acc.reelegir(j.me, aleatorio), aleatorio ? "Plantilla pedida: llega en menos de un minuto" : "Sigues desde cero", null).finally(() => setBusy(false)); };
  return (
    <div className="hoja-bg inicio-bg">
      <div ref={ventana} tabIndex={-1} className="hoja inicio" role="dialog" aria-modal="true" aria-labelledby="reelegir-t">
        <h2 id="reelegir-t">Arreglo de un fallo</h2>
        <p className="note">Algunos equipos se quedaron vacíos por un fallo. <b>Solo esta vez</b> puedes volver a elegir cómo empiezas.</p>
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
