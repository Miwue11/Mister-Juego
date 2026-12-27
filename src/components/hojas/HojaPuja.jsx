// Hoja para pujar por un jugador del mercado: cantidad con atajos de porcentaje y confirmación.
import { useState } from "react";
import { Ficha, Hoja, M } from "../ui.jsx";
import { useAccion } from "../../hooks/useAccion.js";
import { formatMillions } from "../../lib/format.js";
import { coma } from "../../lib/partidos/partidos.js";
import { avisoPuja, leerCifra } from "../../lib/puja.js";

// Atajos de puja: % sobre el valor del jugador.
export const PCTS = [0, 5, 10, 20, 30];

// La puja sube y baja de 10.000 en 10.000.
export const PASO = 10000;

// Lo que suman o restan los botones − y +.
const AJUSTE = 100000;

// Pujar: cifra editable con − y + para afinar, deslizador desde el valor hasta tu puja máxima, con la zona
// verde (te llega con tu saldo) y la ámbar (te endeudas), y chips de % sobre el valor. La acción va arriba y la ficha debajo.
export function HojaPuja({ j, p, puja, onClose, sinFicha }) {
  const run = useAccion();
  const valor = p.valor;
  const saldo = j.miEquipo?.saldo || 0;
  const max = Math.max(valor, j.pujaMax);
  const [cant, setCant] = useState(Math.min(max, puja?.cantidad || valor));
  const [txt, setTxt] = useState(null);
  const aviso = avisoPuja(cant, valor, j.pujaMax);
  const propio = !!j.me && p.vendedor === j.me;
  const llena = !!j.me && j.plantillaLlena(j.me);
  const pct = valor ? (cant / valor - 1) * 100 : 0;
  // Lo que tendrás al cierre sin esta puja: cuenta tus otras pujas y las ventas aceptadas (el saldo futuro de la barra).
  const disponible = j.miEquipo ? j.saldoFuturo + (puja?.cantidad || 0) : saldo;
  const tras = disponible - cant;
  const zonaSaldo = max > valor ? Math.max(0, Math.min(100, ((disponible - valor) / (max - valor)) * 100)) : 100;
  const fijar = v => setCant(Math.max(valor, Math.min(max, Math.round(v / PASO) * PASO)));
  const anterior = puja?.cantidad;
  const deshacerPuja = anterior ? () => j.acc.pujar(j.me, p.id, anterior, j) : () => j.acc.quitarPuja(j.me, p.id);
  return (
    <Hoja title={p.n} onClose={onClose}>
      {propio ? <p className="note">Lo vendes tú. Quítalo desde Mi equipo.</p> : !j.me ? <p className="note">Elige quién eres en Liga para pujar.</p> : !j.miEquipo ? <p className="note">Empieza tu equipo para pujar.</p> : (
        <div className="puja">
          <div className="puja-top">
            <button type="button" className="puja-ajuste" disabled={cant <= valor} onClick={() => fijar(cant - AJUSTE)} aria-label="Bajar 100.000">−</button>
            <label className="puja-cifra">
              <span className="sr-only">Tu puja</span>
              <input inputMode="decimal" value={txt ?? formatMillions(cant).replace(" M", "")} onFocus={e => { setTxt(String(cant / 1e6).replace(".", ",")); e.target.select(); }}
                aria-invalid={!!aviso} onChange={e => { setTxt(e.target.value); setCant(leerCifra(e.target.value, { valor, max, paso: PASO })); }} onBlur={() => setTxt(null)} />
              <span>M</span>
            </label>
            <button type="button" className="puja-ajuste" disabled={cant >= max} onClick={() => fijar(cant + AJUSTE)} aria-label="Subir 100.000">+</button>
          </div>
          {aviso ? <span className="puja-pct mal" role="alert">{aviso}</span>
            : <span className={`puja-pct ${pct > 0 ? "up" : ""}`}>{pct > 0 ? `+${coma(pct.toFixed(1))} % sobre su valor` : "Su valor"}</span>}
          <input type="range" className="puja-range" min={valor} max={max} step={PASO} value={cant} onChange={e => setCant(+e.target.value)}
            style={{ "--zona": `${zonaSaldo}%` }} aria-label="Cantidad de la puja" />
          <div className="puja-escala"><span>Mínimo {formatMillions(valor)}</span><span>Máximo {formatMillions(Math.max(0, j.pujaMax))}</span></div>
          <div className="chips">
            {PCTS.map(x => {
              const v = Math.round((valor * (1 + x / 100)) / PASO) * PASO;
              return <button key={x} type="button" aria-pressed={Math.abs(cant - v) < PASO} className={`chip-f ${Math.abs(cant - v) < PASO ? "on" : ""}`} disabled={v > j.pujaMax} onClick={() => fijar(v)}>{x ? `+${x} %` : "Valor"}</button>;
            })}
          </div>
          <div className="puja-sum">
            <span>Saldo futuro con esta puja <b className={tras < 0 ? "warn" : "ok"}>{formatMillions(tras)}</b></span>
          </div>
          {tras < 0 && <p className="note warn">Si ganas tus pujas te quedas en negativo: si sigues así 1 h antes del primer partido, puntúas 0 y no cobras premio.</p>}
          {llena && <p className="note warn">Tienes la plantilla llena: vende o suelta a alguien antes de pujar.</p>}
          <button className="btn confirma cta" disabled={llena || !!aviso} onClick={() => run(() => j.acc.pujar(j.me, p.id, cant, j), puja ? "Puja cambiada" : "Puja hecha", onClose, deshacerPuja)}>
            {puja ? "Cambiar puja a" : "Pujar"} {formatMillions(cant)}
          </button>
          {puja && <button className="btn rechaza cta2" onClick={() => run(() => j.acc.quitarPuja(j.me, p.id), "Puja retirada", onClose, () => j.acc.pujar(j.me, p.id, puja.cantidad, j))}>Retirar puja de {formatMillions(puja.cantidad)}</button>}
        </div>
      )}
      {!sinFicha && <Ficha p={p} valor={valor} />}
    </Hoja>
  );
}
