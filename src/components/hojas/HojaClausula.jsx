// Ficha de un jugador de otro miembro: pagar su cláusula (clausulazo) o hacerle una oferta.
import { useState } from "react";
import { MoneyInput } from "../MoneyInput.jsx";
import { Confirmar, Ficha, Hoja, M } from "../ui.jsx";
import { useAccion } from "../../hooks/useAccion.js";
import { displayName, formatMillions, formatMoney, parseAmount, formatWhen } from "../../lib/format.js";
import { clausulasCerradas, puedePagar } from "../../../shared/reglas.js";
import { BotonUnaVez } from "../BotonUnaVez.jsx";

// Línea de aviso para la confirmación si el pago te deja en negativo (se puede, hasta la deuda máxima).
const avisoNegativo = tras => (tras < 0 ? [["En negativo", "ponte en positivo 1 h antes del primer partido o puntuarás 0", "warn"]] : []);

// Ficha de un jugador de otro miembro: clausulazo u oferta.
export function HojaClausula({ j, p, onClose, sinFicha }) {
  const run = useAccion();
  const [paso, setPaso] = useState(null);
  const [oferta, setOferta] = useState(formatMoney(p.valor));
  const mia = j.ofertas.find(o => (o.estado === "pendiente" || o.estado === "acordada") && o.de === j.me && o.playerId === p.id);
  const blind = (p.blindadoHasta || 0) > Date.now();
  const cerradas = !j.config.clausulasEnJornada && clausulasCerradas(j.jornadasClausulas);
  const saldo = j.miEquipo?.saldo || 0;
  const llena = j.plantillaLlena(j.me);
  const llega = puedePagar(saldo, p.clausula, j.deudaMax);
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
              lineas={[["Pagas a " + displayName(p.dueno), formatMillions(p.clausula)], ["Saldo ahora", formatMillions(saldo)], ["Saldo después", formatMillions(saldo - p.clausula), saldo - p.clausula < 0 ? "warn" : "ok"], ["Blindado para ti", `${j.config.blindajeHoras} h`], ...avisoNegativo(saldo - p.clausula)]}
              onOk={() => run(() => j.acc.clausulazo(j.me, p.id, j), `¡${p.n} es tuyo!`, onClose)} />
          ) : paso === "oferta" ? (
            <Confirmar okLabel={`Ofrecer ${formatMillions(cantOferta)}`} onCancel={() => setPaso(null)}
              lineas={[["Ofreces a " + displayName(p.dueno), formatMillions(cantOferta)], ["Si acepta, tu saldo", formatMillions(saldo - cantOferta), saldo - cantOferta < 0 ? "warn" : "ok"], ...avisoNegativo(saldo - cantOferta), ["Si la acepta", "se te retira el dinero; el jugador llega al cierre del mercado"], ["Caduca en", `${j.config.ofertaHoras} h si no responde`]]}
              onOk={() => run(() => j.acc.ofertar(j.me, p.id, cantOferta, j), "Oferta enviada", () => setPaso(null))} />
          ) : (
            <>
              {cerradas ? <p className="note warn">Clausulazos cerrados hasta el primer partido. Las ofertas sí.</p>
                : blind ? <p className="note">Blindado hasta {formatWhen(p.blindadoHasta)}.</p>
                : llena ? <p className="note warn">Tienes la plantilla llena: vende o suelta a alguien antes de fichar.</p>
                : <button className="btn confirma cta" disabled={!llega} onClick={() => setPaso("clausula")}>{llega ? `Clausulazo por ${formatMillions(p.clausula)}` : `Te pasas ${formatMillions(p.clausula - saldo - (j.deudaMax || 0))} de tu deuda máxima`}</button>}
              {!llena && !llega && !cerradas && !blind && j.deudaPendiente > 0 && <p className="note">El dinero de tus ventas aceptadas se reconoce en unos minutos.</p>}
              {mia ? (
                <div className="row oferta-mia"><span>Ofreces <M v={mia.cantidad} /></span>{mia.estado === "acordada"
                  ? <span className="tag v">Aceptada, se completa al cierre</span>
                  : <BotonUnaVez className="btn rechaza sm" onClick={() => run(() => j.acc.cancelarOferta(mia.id), "Oferta retirada")}>Retirar</BotonUnaVez>}</div>
              ) : (
                <div className="oferta-fila">
                  <MoneyInput id="oferta" label={`Oferta a ${displayName(p.dueno)}`} value={oferta} onChange={setOferta} />
                  <button className="btn confirma" onClick={() => setPaso("oferta")} disabled={!cantOferta || llena} title={llena ? "Tienes la plantilla llena" : undefined}>Ofrecer</button>
                </div>
              )}
            </>
          )}
        </div>
      )}
      {p.cedidoA && <p className="note">Cedido a {displayName(p.cedidoA)}</p>}
      {!sinFicha && <Ficha p={p} valor={p.valor} />}
    </Hoja>
  );
}
