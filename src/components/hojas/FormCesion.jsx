// Formulario para ceder un jugador tuyo a un rival: a quién, cuántos días y por cuánto.
import { useState } from "react";
import { MoneyInput } from "../MoneyInput.jsx";
import { BotonUnaVez } from "../BotonUnaVez.jsx";
import { useAccion } from "../../hooks/useAccion.js";
import { displayName, formatMoney, parseAmount } from "../../lib/format.js";

// Elegir rival, días y precio, y ofrecer la cesión.
export function FormCesion({ j, p, onDone }) {
  const run = useAccion();
  const otros = j.miembros.filter(m => m !== j.me && j.equipos[m]?.inicio);
  const [a, setA] = useState(otros[0] || "");
  const [dias, setDias] = useState(7);
  const [precio, setPrecio] = useState(formatMoney(Math.round(p.valor * 0.05)));
  if (j.misVentas.some(i => String(i.id) === String(p.id))) return <p className="note">Está en venta: quítalo del mercado para cederlo.</p>;
  if (!otros.length) return <p className="note">No hay rivales con equipo.</p>;
  return (
    <div className="grid2">
      <div><label>A</label><select value={a} onChange={e => setA(e.target.value)}>{otros.map(m => <option key={m} value={m}>{displayName(m)}</option>)}</select></div>
      <div><label>Días</label><select value={dias} onChange={e => setDias(+e.target.value)}>{[3, 7, 14, 28].map(d => <option key={d} value={d}>{d}</option>)}</select></div>
      <MoneyInput id="precio" label="Precio" value={precio} onChange={setPrecio} />
      <div className="btns end"><BotonUnaVez className="btn confirma" onClick={() => run(() => j.acc.ofrecerCesion(j.me, p.id, a, dias, parseAmount(precio), j), "Cesión ofrecida", onDone)}>Ofrecer</BotonUnaVez></div>
    </div>
  );
}
