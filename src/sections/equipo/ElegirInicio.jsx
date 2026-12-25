// Primer paso al entrar en una liga (rellenar el equipo o empezar desde cero) y la segunda
// oportunidad, solo una vez, para quien se quedó con el equipo vacío por el fallo del 1 de diciembre.
import { useEffect, useRef, useState } from "react";
import { useVentana } from "../../hooks/useVentana.js";
import { bloquearFondo, soltarFondo } from "../../components/ui.jsx";
import { useAccion } from "../../hooks/useAccion.js";
import { formatMillions } from "../../lib/format.js";

// Lo primero al entrar en una liga: elegir cómo empiezas. Solo se elige una vez (la base de datos
// no deja crear el equipo dos veces), así que no se puede cerrar sin decidir.
export function ElegirInicio({ j }) {
  const run = useAccion();
  const [busy, setBusy] = useState(false);
  const [modo, setModo] = useState(null);
  const saldo = formatMillions(j.config.saldoInicial);
  useEffect(() => { bloquearFondo(); return soltarFondo; }, []);
  const ventana = useRef(null);
  useVentana(ventana);
  const go = () => { setBusy(true); run(() => j.acc.empezar(j.me, modo, j), modo === "aleatorio" ? "Plantilla pedida: llega en menos de un minuto" : "¡Equipo creado!", null).finally(() => setBusy(false)); };
  const opciones = [
    { v: "aleatorio", t: "Rellenar el equipo", d: `15 jugadores al azar (2 PT, 4 DF, 6 MC, 3 DL). Su valor se descuenta de los ${saldo} y juegas desde la primera jornada.`, off: !j.pool.length, espera: "Cargando la lista de jugadores…" },
    { v: "vacio", t: "Desde cero", d: `Empiezas con ${saldo} y la plantilla vacía: fichas todo tú en el mercado.` }
  ];
  return (
    <div className="hoja-bg inicio-bg">
      <div ref={ventana} tabIndex={-1} className="hoja inicio" role="dialog" aria-modal="true" aria-labelledby="inicio-t">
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
        <button className="btn confirma cta" disabled={!modo || busy} onClick={go}>
          {!modo ? "Elige una opción" : modo === "aleatorio" ? "Rellenar mi equipo" : `Empezar con ${saldo}`}
        </button>
      </div>
    </div>
  );
}
