// Un jugador del mercado, calcado de Mister: arriba quién lo vende y si es su último día; en la tarjeta, una
// columna con escudo, puesto y puntos, la foto, el nombre grande, su valor con la flecha del día, la media
// con la racha y el próximo rival. Tiene forma de entrada: a la derecha, la matriz es el botón de puja
// («Pujar» y el precio, o «Tu puja» en cobre) separada por una línea discontinua.
import { VerEquipo } from "../../components/VerEquipo.jsx";
import { Escudo, Foto, PosTag, Racha, Rival, Semaforo } from "../../components/jugador/index.js";
import { displayName, formatMoney, nombreCorto } from "../../lib/format.js";

// Quién lo vende: "Tú", el nombre del miembro o "Libre" si sale de la liga.
const vendedorDe = (j, p) => (p.vendedor === j.me ? "Tú" : p.vendedor ? displayName(p.vendedor) : "Libre");

// Flecha del cambio de valor de hoy (verde si sube, roja si baja), sin la cifra para no quitar sitio al nombre.
function Flecha({ v, vp }) {
  const d = (+v || 0) - (+vp || 0);
  if (!vp || !d) return null;
  return <span className={`tm-flecha ${d > 0 ? "up" : "down"}`} aria-label={d > 0 ? "Sube hoy" : "Baja hoy"}>{d > 0 ? "↑" : "↓"}</span>;
}

// ¿Sale del mercado en el próximo cierre? Las pujas se resuelven en cada cierre; esto solo avisa de que no sigue después.
const ultimoDia = (j, p) => !p.vendedor && p.hasta && j.mercado?.cierre && p.hasta <= j.mercado.cierre + 6e4;

export function FilaMercado({ j, p, puja, abrir }) {
  const propio = p.vendedor === j.me;
  const nombre = p.n || p.nombre || p.id;
  const accion = propio ? `${nombre} está en venta, lo vendes tú` : puja ? `Cambiar tu puja por ${nombre}, actual ${formatMoney(puja.cantidad)}` : `Pujar por ${nombre}, mínimo ${formatMoney(p.valor)}`;
  return (
    <div className="fm">
      <span className="fm-cab">{p.vendedor ? <VerEquipo m={p.vendedor}>{vendedorDe(j, p)}</VerEquipo> : vendedorDe(j, p)}{ultimoDia(j, p) ? ", último día" : ""}</span>
      <div className="fm-fila">
        <button type="button" className="tm" onClick={() => abrir(p.id)}>
          <span className="tm-izq"><Escudo eq={p.eq} esc={p.esc} size={22} /><PosTag pos={p.pos} /><b className="tm-pts">{p.pts ?? "–"}</b></span>
          <span className="tm-foto"><Foto p={p} /><Semaforo p={p} /></span>
          <span className="tm-main">
            <span className="tm-nom">{nombreCorto(p.n || p.nombre) || p.id}</span>
            <span className="tm-valor">{formatMoney(p.valor)} <Flecha v={p.v} vp={p.vp} /></span>
            <span className="tm-linea">{p.avg != null && <b className="tm-media">{String(p.avg).replace(".", ",")}</b>}<Racha r={p.r} /><Rival eq={p.eq} /></span>
          </span>
        </button>
        <button type="button" className={`fm-precio ${puja ? "con-puja" : ""}`} disabled={propio}
          onClick={() => abrir(p.id, "pujar")} aria-label={accion}>
          <small>{propio ? "Tuyo" : puja ? "Tu puja" : "Pujar"}</small>
          <b>{propio ? "En venta" : formatMoney(puja ? puja.cantidad : p.valor)}</b>
        </button>
      </div>
    </div>
  );
}
