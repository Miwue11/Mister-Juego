// Hoja para pujar por un jugador del mercado: cantidad con atajos de porcentaje y confirmación.
import { useState } from "react";
import { Ficha, Hoja, M } from "../../components/ui.jsx";
import { useAccion } from "../../hooks/useAccion.js";
import { formatMillions } from "../../lib/format.js";

// Atajos de puja: % sobre el valor del jugador.
export const PCTS = [0, 5, 10, 20, 30];

// La puja sube y baja de 10.000 en 10.000.
export const PASO = 10000;

// Pujar: deslizador desde el valor hasta tu puja máxima, con la zona verde (te llega con tu saldo) y
// la ámbar (te endeudas); chips de % sobre el valor y cifra editable. La acción va arriba y la ficha debajo.
export function HojaPuja({ j, p, puja, onClose, sinFicha }) {
  const run = useAccion();
  const valor = p.valor;
  const saldo = j.miEquipo?.saldo || 0;
  const max = Math.max(valor, j.pujaMax);
  const [cant, setCant] = useState(Math.min(max, puja?.cantidad || valor));
  const [txt, setTxt] = useState(null);
  const propio = !!j.me && p.vendedor === j.me;
  const pct = valor ? (cant / valor - 1) * 100 : 0;
  const tras = saldo - cant;
  const zonaSaldo = max > valor ? Math.max(0, Math.min(100, ((saldo - valor) / (max - valor)) * 100)) : 100;
  const fijar = v => setCant(Math.max(valor, Math.min(max, Math.round(v / PASO) * PASO)));
  const anterior = puja?.cantidad;
  const deshacerPuja = anterior ? () => j.acc.pujar(j.me, p.id, anterior, j) : () => j.acc.quitarPuja(j.me, p.id);
  return (
    <Hoja title={p.n} onClose={onClose}>
      {propio ? <p className="note">Lo vendes tú. Quítalo desde Mi equipo.</p> : !j.me ? <p className="note">Elige quién eres en Liga para pujar.</p> : !j.miEquipo ? <p className="note">Empieza tu equipo para pujar.</p> : (
        <div className="puja">
          <div className="puja-top">
            <span className="k">Valor {formatMillions(valor)}</span>
            <label className="puja-cifra">
              <span className="sr-only">Tu puja</span>
              <input inputMode="decimal" value={txt ?? formatMillions(cant).replace(" M", "")} onFocus={e => { setTxt(String(cant / 1e6).replace(".", ",")); e.target.select(); }}
                onChange={e => setTxt(e.target.value)} onBlur={() => { const v = parseFloat(String(txt).replace(",", ".")); if (!isNaN(v)) fijar(v * 1e6); setTxt(null); }} />
              <span>M</span>
            </label>
            <span className={`puja-pct ${pct > 0 ? "up" : ""}`}>{pct > 0 ? `+${pct.toFixed(0)} %` : "al valor"}</span>
          </div>
          <input type="range" className="puja-range" min={valor} max={max} step={PASO} value={cant} onChange={e => setCant(+e.target.value)}
            style={{ "--zona": `${zonaSaldo}%` }} aria-label="Cantidad de la puja" />
          <div className="puja-escala"><span>valor</span>{zonaSaldo > 8 && zonaSaldo < 92 && <span style={{ left: `${zonaSaldo}%` }}>tu saldo</span>}<span>máx {formatMillions(max)}</span></div>
          <div className="chips">
            {PCTS.map(x => {
              const v = Math.round((valor * (1 + x / 100)) / PASO) * PASO;
              return <button key={x} type="button" className={`chip-f ${Math.abs(cant - v) < PASO ? "on" : ""}`} disabled={v > max} onClick={() => fijar(v)}>{x ? `+${x} %` : "Valor"}</button>;
            })}
          </div>
          <div className="puja-sum">
            <span>Prima <b>{formatMillions(cant - valor)}</b></span>
            <span>Saldo tras puja <b className={tras < 0 ? "warn" : "ok"}>{formatMillions(tras)}</b></span>
          </div>
          {tras < 0 && <p className="note warn">Te endeudas: tendrás que vender antes de 1 h del primer partido o puntuarás 0.</p>}
          <button className="btn ok cta" onClick={() => run(() => j.acc.pujar(j.me, p.id, cant, j), puja ? "Puja cambiada" : "Puja hecha", onClose, deshacerPuja)}>
            {puja ? "Cambiar puja a" : "Pujar"} {formatMillions(cant)}
          </button>
          {puja && <button className="btn ghost cta2" onClick={() => run(() => j.acc.quitarPuja(j.me, p.id), "Puja retirada", onClose, () => j.acc.pujar(j.me, p.id, puja.cantidad, j))}>Retirar puja de {formatMillions(puja.cantidad)}</button>}
          <p className="note">Pujas secretas · cierra a las {j.config.cierreHora}:00 · si empatan, gana quien pujó antes.</p>
        </div>
      )}
      {!sinFicha && <Ficha p={p} valor={valor} />}
    </Hoja>
  );
}
