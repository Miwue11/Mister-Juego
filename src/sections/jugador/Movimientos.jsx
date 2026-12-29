// Últimos movimientos del jugador en la liga (fichajes, clausulazos, traspasos, ventas, cesiones), de lo más nuevo a lo más viejo.
import { VerEquipo } from "../../components/VerEquipo.jsx";
import { useColeccion } from "../../hooks/useColeccion.js";
import { formatMoney } from "../../lib/format.js";
import { nombreDe } from "../../components/Avatar.jsx";

const TIPOS = { fichaje: "Fichaje", clausulazo: "Clausulazo", traspaso: "Traspaso", venta: "Venta", cesion: "Cesión" };
// Quién da y quién recibe en cada tipo de movimiento.
const RUTA = {
  fichaje: e => [e.otro || "mercado", e.autor], clausulazo: e => [e.otro, e.autor], venta: e => [e.autor, e.a === "liga" ? "liga" : "mercado"],
  traspaso: e => [e.autor, e.otro], cesion: e => [e.otro, e.autor]
};
const fecha = ts => new Date(ts).toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/Madrid" });

// Lista de movimientos (solo los públicos de la liga).
export function Movimientos({ j, p }) {
  const eventos = useColeccion(`ligas/${j.codigo}/juegoEventos`, { filtro: ["jugador", String(p.id)] });
  const lista = (eventos || []).filter(e => TIPOS[e.tipo] && e.publico !== false).sort((a, b) => (b.ts || 0) - (a.ts || 0)).slice(0, 8);
  if (!lista.length) return null;
  return (
    <section className="pj-sec">
      <h3>Últimos movimientos</h3>
      <div className="pj-lista">
        {lista.map(e => {
          const [de, a] = RUTA[e.tipo](e);
          return (
            <div key={e.id} className="pj-mov">
              <span><small>{fecha(e.ts)}, {TIPOS[e.tipo]}</small><span>De <VerEquipo m={de}><b>{nombreDe(de)}</b></VerEquipo> a <VerEquipo m={a}><b>{nombreDe(a)}</b></VerEquipo></span></span>
              {e.cantidad != null && <b className="pj-mov-c">{formatMoney(e.cantidad)}</b>}
            </div>
          );
        })}
      </div>
    </section>
  );
}
