// Próximo partido del jugador y, si Mister ya dio la alineación, si sale de titular (probable o confirmado).
import { buscarPartido } from "../../lib/partidos/buscarPartido.js";
import { HojaPartido } from "../../components/partido/HojaPartido.jsx";
import { useState } from "react";
import { Escudo } from "../../components/ui.jsx";
import { enElOnce } from "../../lib/partidos/onces.js";
import { horaPartido } from "../../lib/partidos/proxima.js";

// Tarjeta del próximo partido (de su ficha o de la jornada actual) con el estado en la alineación.
export function ProximoPartido({ j, p, ficha }) {
  const [ver, setVer] = useState(false);
  const prox = ficha?.proximo?.ts > Date.now() ? ficha.proximo : null;
  const r0 = j.rivales?.[p.eq];
  const r = r0 && r0.estado !== "played" ? r0 : null;
  const partido = prox ? { local: prox.local, visitante: prox.visitante, ts: prox.ts } : r ? { local: r.casa ? p.eq : r.rival, visitante: r.casa ? r.rival : p.eq, ts: r.ts } : null;
  if (!partido) return null;
  const hallado = buscarPartido(j.actual, j.calendario, partido.local, partido.visitante);
  // La alineación solo se sabe de la jornada en vigor: de otro partido no se dice nada.
  const o = hallado && hallado.n === j.actual?.numero ? enElOnce([hallado.m], p) : null;
  const texto = !o ? null : o.titular ? (o.confirmada ? "Titular confirmado en este partido" : "Posible titular en este partido") : (o.confirmada ? "No sale de titular en este partido" : "No sale en la alineación probable");
  const abrir = hallado ? () => setVer(true) : undefined;
  return (
    <section className="pj-sec">
      <h3>Próximo partido</h3>
      <button type="button" className="pj-partido" onClick={abrir} disabled={!abrir} aria-label="Ver el partido">
        <Escudo eq={partido.local} size={32} /><span className="vs">vs</span><Escudo eq={partido.visitante} size={32} />
        <span className="pj-hora">{horaPartido(partido.ts)}</span>
      </button>
      {texto && <button type="button" className={`pj-once ${o.titular ? "si" : "no"} ${o.confirmada ? "conf" : ""}`} onClick={abrir}><span>{texto}</span><span aria-hidden="true">→</span></button>}
      {ver && <HojaPartido n={hallado.n} partido={hallado.m} onClose={() => setVer(false)} />}
    </section>
  );
}
