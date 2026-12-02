// Tus movimientos de dinero en la liga (fichajes, ventas, premios…), del más reciente al más antiguo.
import { useEffect, useState } from "react";
import { Card } from "../../components/Card.jsx";
import { displayName, formatMillions, formatSigned, formatWhen } from "../../lib/format.js";
import { watchCollection } from "../../services/store.js";

// Lista de tus movimientos de dinero con su concepto e importe.
export function Movimientos({ j }) {
  const [rows, setRows] = useState([]);
  // Solo tus movimientos: los de los demás no se pueden leer.
  useEffect(() => (j.me ? watchCollection(`ligas/${j.codigo}/juegoMovs`, setRows, () => setRows([]), { filtro: ["member", j.me] }) : undefined), [j.me, j.codigo]);
  const mios = [...rows].sort((a, b) => (b.ts || 0) - (a.ts || 0)).slice(0, 40);
  return (
    <Card title={`${displayName(j.me)} · ${formatMillions(j.miEquipo?.saldo || 0)}`}>
      {mios.map(r => (
        <div key={r.id} className="row pl">
          <span><span className="pn" style={{ fontSize: 15 }}>{r.concepto}</span><br /><span className="sub">{formatWhen(r.ts)}</span></span>
          <b className={`mono ${r.cantidad < 0 ? "err" : "up"}`}>{formatSigned(r.cantidad)}</b>
        </div>
      ))}
      {!mios.length && <p className="note">Sin movimientos.</p>}
    </Card>
  );
}
