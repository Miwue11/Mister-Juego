// Cifras del jugador en dos bloques: lo que juega (puntos, media, partidos y goles) en placas de marcador y lo
// que cuesta (valor y cláusula) junto debajo.
import { Delta } from "../../components/ui.jsx";

const num = v => (v == null ? "–" : Number(v).toLocaleString("es-ES"));

// Cifras principales; la cláusula solo si tiene dueño, y partidos y goles cuando llega su historial.
// `jornadas` (opcional): puntos por jornada de la liga; con ellas, total y media salen de la liga y no de Mister.
export function Cifras({ p, ficha, jornadas }) {
  const jugadas = (jornadas || []).filter(x => x.pts != null);
  const deLiga = jugadas.length > 0;
  const total = jugadas.reduce((a, x) => a + x.pts, 0);
  const media = deLiga ? (Math.round((total / jugadas.length) * 10) / 10).toString() : p.avg != null ? String(p.avg) : null;
  const placas = [
    ["Puntos", num(deLiga ? total : p.pts)],
    ["Media", media != null ? media.replace(".", ",") : "–"],
    ficha?.partidos != null ? ["Partidos", num(ficha.partidos)] : null,
    ficha?.goles != null ? ["Goles", num(ficha.goles)] : null
  ].filter(Boolean);
  return (
    <div className="pj-cifras">
      <div className="pj-placas">{placas.map(([k, v]) => <div key={k}><small>{k}</small><b>{v}</b></div>)}</div>
      <div className="pj-dinero">
        <div><small>Valor</small><b>{num(p.valor)}</b><Delta v={p.v} vp={p.vp} /></div>
        {p.clausula ? <div><small>Cláusula</small><b>{num(p.clausula)}</b></div> : null}
      </div>
    </div>
  );
}
