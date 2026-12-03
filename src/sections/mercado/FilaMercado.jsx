// Un jugador del mercado como en Mister: arriba quién lo vende y cuánto le queda; a la derecha un botón
// con el precio (o tu puja) que abre directamente la hoja para pujar.
import { Jugador } from "../../components/ui.jsx";
import { displayName, formatMoney, quedaEn } from "../../lib/format.js";

// Quién lo vende: "Tú", el nombre del miembro o "Libre" si sale de la liga.
const vendedorDe = (j, p) => (p.vendedor === j.me ? "Tú" : p.vendedor ? displayName(p.vendedor) : "Libre");

export function FilaMercado({ j, p, puja, abrir }) {
  const propio = p.vendedor === j.me;
  const queda = quedaEn(p.hasta);
  return (
    <div className="fm">
      <span className="fm-cab">{vendedorDe(j, p)}{queda ? `, finaliza en ${queda}` : ""}</span>
      <div className="fm-fila">
        <Jugador p={p} onClick={() => abrir(p.id)} />
        <button type="button" className={`fm-precio ${puja ? "con-puja" : ""}`} disabled={propio}
          onClick={() => abrir(p.id, "pujar")} aria-label={propio ? "Lo vendes tú" : puja ? "Cambiar tu puja" : "Pujar"}>
          {propio ? "En venta" : formatMoney(puja ? puja.cantidad : p.valor)}
        </button>
      </div>
    </div>
  );
}
