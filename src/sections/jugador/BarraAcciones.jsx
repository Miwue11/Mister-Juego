// Barra fija abajo con lo que puedes hacer con el jugador según de quién sea:
// tuyo → Gestionar (vender, ceder) y Cláusula; en el mercado → Pujar; de otro miembro → Clausular u ofertar.
import { formatMillions } from "../../lib/format.js";

// Botones de la barra (abren las hojas de cada acción).
export function BarraAcciones({ j, p, modo, abrir }) {
  const puja = j.misPujas?.find(x => String(x.playerId) === String(p.id));
  if (modo === "libre") return <div className="pj-barra"><p className="note">Libre: puede salir en el mercado cualquier día.</p></div>;
  return (
    <div className="pj-barra">
      {modo === "mio" && !p.cedidoPor && <>
        <button className="btn ghost" onClick={() => abrir("gestionar")}>Gestionar</button>
        <button className="btn ok" onClick={() => abrir("clausula")}>Cláusula</button>
      </>}
      {modo === "mio" && p.cedidoPor && <p className="note">Cedido: vuelve con su dueño al acabar la cesión.</p>}
      {modo === "mercado" && <button className="btn ok" onClick={() => abrir("pujar")}>{puja ? `Cambiar puja · ${formatMillions(puja.cantidad)}` : "Pujar"}</button>}
      {modo === "rival" && <button className="btn ok" onClick={() => abrir("clausular")}>Clausular u ofertar</button>}
    </div>
  );
}
