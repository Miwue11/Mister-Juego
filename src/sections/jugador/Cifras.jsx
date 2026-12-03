// Fila de cifras del jugador (se desliza en horizontal): puntos, media, valor, cláusula, partidos y goles.
import { Delta } from "../../components/ui.jsx";

const num = v => (v == null ? "–" : Number(v).toLocaleString("es-ES"));

// Cifras principales; la cláusula solo si tiene dueño.
export function Cifras({ p, ficha }) {
  const cifras = [
    ["Puntos", num(p.pts)],
    ["Media", p.avg != null ? String(p.avg).replace(".", ",") : "–"],
    ["Valor", num(p.valor), <Delta key="d" v={p.v} vp={p.vp} />],
    p.clausula ? ["Cláusula", num(p.clausula)] : null,
    ["Partidos", num(ficha?.partidos)],
    ["Goles", num(ficha?.goles)]
  ].filter(Boolean);
  return (
    <div className="pj-cifras">
      {cifras.map(([k, v, extra]) => <div key={k}><small>{k}</small><b>{v}</b>{extra}</div>)}
    </div>
  );
}
