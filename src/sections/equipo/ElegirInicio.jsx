// Primer paso al entrar en una liga (rellenar el equipo o empezar desde cero) y la segunda
// oportunidad, solo una vez, para quien se quedó con el equipo vacío por el fallo del 1 de diciembre.
import { useEffect, useState } from "react";
import { bloquearFondo, soltarFondo } from "../../components/ui.jsx";
import { useAccion } from "../../hooks/useAccion.js";
import { formatMillions } from "../../lib/format.js";
import { ARREGLO_PLANTILLA } from "../../../shared/reglas.js";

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

// Aviso del arreglo: volver a elegir cómo empiezas (una sola vez).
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

// Mientras el árbitro sortea tu plantilla aleatoria no se puede usar el juego (ni pujar con los 50 M
// que aún no se han descontado): pantalla de espera que se quita sola cuando llegan los jugadores.
export function Sorteando() {
  useEffect(() => { bloquearFondo(); return soltarFondo; }, []);
  return (
    <div className="hoja-bg inicio-bg">
      <div className="hoja inicio" role="dialog" aria-modal="true" aria-labelledby="sorteo-t" aria-busy="true">
        <h2 id="sorteo-t">Sorteando tu plantilla…</h2>
        <p className="note">El árbitro está eligiendo tus 15 jugadores. Suele tardar menos de un minuto; en cuanto lleguen, entras al juego.</p>
        <div className="sorteo-barra" aria-hidden="true"><i /></div>
      </div>
    </div>
  );
}
