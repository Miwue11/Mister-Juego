// Gestión de la cláusula con una barra, como en Mister: arriba tu saldo ahora y cómo quedaría, en medio la
// cláusula en grande y la barra (de la cláusula base a la subida más alta que puedes pagar, con candado),
// y abajo el botón con lo que pagas (subir) o recuperas (bajar). Cada paso de la barra es una subida.
// Puedes subirla aunque te quedes en negativo, hasta tu deuda máxima (como la puja máxima).
import { useState } from "react";
import { clausulaDe, costeSubida, devolucionBajada } from "../../../shared/reglas.js";
import { useAccion } from "../../hooks/useAccion.js";
import { formatMoney } from "../../lib/format.js";

const MAX_PASOS = 12;

// Coste de pasar de `desde` a `hasta` subidas (negativo = lo que recuperas al bajar).
export function costeCambio(p, c, desde, hasta) {
  let total = 0;
  for (let n = desde; n < hasta; n++) total += costeSubida(p, p.valor, c, n);
  for (let n = desde; n > hasta; n--) total -= devolucionBajada(p, p.valor, c, n);
  return total;
}

// Subida más alta que te puedes pagar partiendo de la actual (`disponible` = saldo + deuda máxima).
function maxAlcanzable(p, c, actual, disponible) {
  let n = actual, gastado = 0;
  while (n < actual + MAX_PASOS && gastado + costeSubida(p, p.valor, c, n) <= disponible) gastado += costeSubida(p, p.valor, c, n++);
  return n;
}

// La barra de la cláusula con su resumen y su botón.
export function ClausulaSlider({ j, p, onDone }) {
  const run = useAccion();
  const actual = p.subidas || 0;
  const saldo = j.miEquipo?.saldo || 0;
  // Deuda máxima = lo mismo que la puja máxima por encima de tu saldo (un % del valor de tu plantilla).
  // Para no pasarse de lo que comprueba el servidor, si el árbitro ya guardó su cifra se usa la menor.
  const propia = Math.max(0, (j.pujaMax || 0) - saldo);
  const deuda = j.miEquipo?.limite ? Math.min(propia, j.miEquipo.limite) : propia;
  const tope = maxAlcanzable(p, j.config, actual, saldo + deuda);
  const [n, setN] = useState(actual);
  const [enviando, setEnviando] = useState(false);
  const coste = costeCambio(p, j.config, actual, n);
  const clausula = clausulaDe({ ...p, subidas: n }, p.valor, j.config);
  const pct = tope > 0 ? (n / tope) * 100 : 0;
  const guardar = () => {
    setEnviando(true);
    run(() => j.acc.cambiarClausula(j.me, p.id, j, actual, n), coste > 0 ? "Cláusula subida" : "Cláusula bajada", onDone).finally(() => setEnviando(false));
  };
  return (
    <div className="csl">
      <div className="csl-resumen">
        <div><b>{formatMoney(saldo)}</b><small>Saldo actual</small></div>
        <div><b className={saldo - coste < 0 ? "bad" : ""}>{formatMoney(saldo - coste)}</b><small>Saldo después</small></div>
        <div><b>{formatMoney(deuda)}</b><small>Deuda máxima</small></div>
      </div>
      <b className="csl-valor">{formatMoney(clausula)}</b>
      <small className="csl-subidas">{n === actual ? `${actual} subida${actual === 1 ? "" : "s"}` : `${actual} → ${n} subidas`}</small>
      <input type="range" className="csl-barra" min={0} max={Math.max(tope, 1)} step={1} value={n} disabled={tope === 0}
        onChange={e => setN(+e.target.value)} style={{ "--pct": `${pct}%` }} aria-label="Subidas de la cláusula" aria-valuetext={formatMoney(clausula)} />
      <div className="csl-escala"><span>Mín.</span><span aria-label="Máximo que puedes pagar">🔒</span></div>
      {n === actual ? (
        <p className="csl-pista">{tope === 0 ? "No tienes saldo para subirla." : "Desliza para subir o bajar la cláusula"}</p>
      ) : (
        <>
          <p className="csl-pista">{coste > 0 ? "Subir cláusula pagando…" : "Bajar cláusula y recuperar…"}</p>
          {saldo - coste < 0 && <p className="note warn">Te quedas en negativo. Si sigues así 1 h antes del primer partido de la jornada, esa jornada puntúas 0.</p>}
          <button className={`btn ${coste > 0 ? "ok" : "ghost"} cta csl-boton`} disabled={enviando} onClick={guardar}>
            {coste > 0 ? `Pagar ${formatMoney(coste)}` : `Recuperar ${formatMoney(-coste)}`}
          </button>
        </>
      )}
      <p className="note">Cada subida es un {j.config.subidaPct ?? 20} % más sobre la cláusula que ya tiene y cuesta un 40 % de lo que sube (como en Mister); bajar devuelve la mitad.</p>
    </div>
  );
}
