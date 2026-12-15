// Fila de cifras del jugador (se desliza en horizontal): puntos, media, valor, cláusula, partidos y goles.
import { Delta } from "../../components/ui.jsx";

const num = v => (v == null ? "–" : Number(v).toLocaleString("es-ES"));

// Cifras principales; la cláusula solo si tiene dueño, y partidos y goles cuando llega su historial.
// `jornadas` (opcional): puntos por jornada de la liga; con ellas, total y media salen de la liga y no de Mister.
export function Cifras({ p, ficha, jornadas }) {
  const jugadas = (jornadas || []).filter(x => x.pts != null);
  const deLiga = jugadas.length > 0;
  const total = jugadas.reduce((a, x) => a + x.pts, 0);
  const media = deLiga ? (Math.round((total / jugadas.length) * 10) / 10).toString() : p.avg != null ? String(p.avg) : null;
  const cifras = [
    ["Puntos", num(deLiga ? total : p.pts)],
    ["Media", media != null ? media.replace(".", ",") : "–"],
    ["Valor", num(p.valor), <Delta key="d" v={p.v} vp={p.vp} />],
    p.clausula ? ["Cláusula", num(p.clausula)] : null,
    ficha?.partidos != null ? ["Partidos", num(ficha.partidos)] : null,
    ficha?.goles != null ? ["Goles", num(ficha.goles)] : null
  ].filter(Boolean);
  return (
    <div className="pj-cifras">
      {cifras.map(([k, v, extra]) => <div key={k}><small>{k}</small><b>{v}</b>{extra}</div>)}
    </div>
  );
}
