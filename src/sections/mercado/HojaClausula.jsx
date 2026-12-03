// Ficha de un jugador de otro miembro: pagar su cláusula (clausulazo) o hacerle una oferta.
import { useState } from "react";
import { MoneyInput } from "../../components/MoneyInput.jsx";
import { Confirmar, Ficha, Hoja, M } from "../../components/ui.jsx";
import { useAccion } from "../../hooks/useAccion.js";
import { displayName, formatMillions, formatMoney, parseAmount, formatWhen } from "../../lib/format.js";
import { clausulasCerradas } from "../../../shared/reglas.js";

// Ficha de un jugador de otro miembro: clausulazo u oferta.
export function HojaClausula({ j, p, onClose, sinFicha }) {
  const run = useAccion();
  const [paso, setPaso] = useState(null);
  const [oferta, setOferta] = useState(formatMoney(p.valor));
  const mia = j.ofertas.find(o => (o.estado === "pendiente" || o.estado === "acordada") && o.de === j.me && o.playerId === p.id);
  const blind = (p.blindadoHasta || 0) > Date.now();
  const enJuego = !j.config.clausulasEnJornada && clausulasCerradas(j.jornadasClausulas);
  const saldo = j.miEquipo?.saldo || 0;
  const cantOferta = parseAmount(oferta) || 0;
  return (
    <Hoja title={p.n} onClose={onClose}>
      {j.miEquipo && !p.cedidoA && (
        <div className="acciones-top">
          <div className="cifras">
            <div><span className="k">Cláusula</span><b>{formatMillions(p.clausula)}</b></div>
            <div><span className="k">Dueño</span><b style={{ fontSize: 17 }}>{displayName(p.dueno)}</b></div>
            <div><span className="k">Tu saldo</span><b className={saldo < p.clausula ? "warn" : ""}>{formatMillions(saldo)}</b></div>
          </div>
          {paso === "clausula" ? (
            <Confirmar okLabel={`Pagar ${formatMillions(p.clausula)}`} onCancel={() => setPaso(null)}
              lineas={[["Pagas a " + displayName(p.dueno), formatMillions(p.clausula)], ["Saldo ahora", formatMillions(saldo)], ["Saldo después", formatMillions(saldo - p.clausula), saldo - p.clausula < 0 ? "warn" : "ok"], ["Blindado para ti", `${j.config.blindajeHoras} h`]]}
              onOk={() => run(() => j.acc.clausulazo(j.me, p.id, j), `¡${p.n} es tuyo!`, onClose)} />
          ) : paso === "oferta" ? (
            <Confirmar okLabel={`Ofrecer ${formatMillions(cantOferta)}`} onCancel={() => setPaso(null)}
              lineas={[["Ofreces a " + displayName(p.dueno), formatMillions(cantOferta)], ["Si acepta, tu saldo", formatMillions(saldo - cantOferta), saldo - cantOferta < 0 ? "warn" : "ok"], ["Si la acepta", "se te retira el dinero; el jugador llega al cierre del mercado"], ["Caduca en", `${j.config.ofertaHoras} h si no responde`]]}
              onOk={() => run(() => j.acc.ofertar(j.me, p.id, cantOferta, j), "Oferta enviada", () => setPaso(null))} />
          ) : (
            <>
              {enJuego ? <p className="note warn">Clausulazos cerrados las 24 h antes de que empiece la jornada; se abren con el primer partido. Las ofertas sí puedes hacerlas.</p>
                : blind ? <p className="note">Blindado hasta {formatWhen(p.blindadoHasta)}.</p>
                : <button className="btn ok cta" disabled={saldo < p.clausula} onClick={() => setPaso("clausula")}>{saldo < p.clausula ? `Te faltan ${formatMillions(p.clausula - saldo)}` : `Clausulazo · ${formatMillions(p.clausula)}`}</button>}
              {mia ? (
                <div className="row oferta-mia"><span>Ofreces <M v={mia.cantidad} /></span>{mia.estado === "acordada"
                  ? <span className="tag v">Aceptada · se completa al cierre</span>
                  : <button className="btn ghost sm" onClick={() => run(() => j.acc.cancelarOferta(mia.id), "Oferta retirada")}>Retirar</button>}</div>
              ) : (
                <div className="oferta-fila">
                  <MoneyInput id="oferta" label={`Oferta a ${displayName(p.dueno)}`} value={oferta} onChange={setOferta} />
                  <button className="btn" onClick={() => setPaso("oferta")} disabled={!cantOferta}>Ofrecer</button>
                </div>
              )}
            </>
          )}
        </div>
      )}
      {p.cedidoA && <p className="note">Cedido a {displayName(p.cedidoA)}: no se puede clausular ni ofertar.</p>}
      {!sinFicha && <Ficha p={p} valor={p.valor} />}
    </Hoja>
  );
}
