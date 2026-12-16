// Próximo partido del jugador y, si Mister ya dio la alineación, si sale de titular (probable o confirmado).
import { Escudo } from "../../components/ui.jsx";
import { enElOnce } from "../../lib/partidos/onces.js";
import { horaPartido } from "../../lib/partidos/proxima.js";

// Tarjeta del próximo partido (de su ficha o de la jornada actual) con el estado en la alineación.
export function ProximoPartido({ j, p, ficha, onPartido }) {
  const prox = ficha?.proximo?.ts > Date.now() ? ficha.proximo : null;
  const r0 = j.rivales?.[p.eq];
  const r = r0 && r0.estado !== "played" ? r0 : null;
  const partido = prox ? { local: prox.local, visitante: prox.visitante, ts: prox.ts } : r ? { local: r.casa ? p.eq : r.rival, visitante: r.casa ? r.rival : p.eq, ts: r.ts } : null;
  if (!partido) return null;
  const o = enElOnce(j.actual?.partidos, p);
  const texto = !o ? null : o.titular ? (o.confirmada ? "Titular confirmado en este partido" : "Posible titular en este partido") : (o.confirmada ? "No sale de titular en este partido" : "No sale en la alineación probable");
  return (
    <section className="pj-sec">
      <h3>Próximo partido</h3>
      <div className="pj-partido">
        <Escudo eq={partido.local} size={32} /><span className="vs">vs</span><Escudo eq={partido.visitante} size={32} />
        <span className="pj-hora">{horaPartido(partido.ts)}</span>
      </div>
      {texto && <button type="button" className={`pj-once ${o.titular ? "si" : "no"} ${o.confirmada ? "conf" : ""}`} onClick={onPartido}><span>{texto}</span><span aria-hidden="true">→</span></button>}
    </section>
  );
}
