// Un jugador del buscador como en Mister: arriba de quién es y su cláusula (o si está libre o en el
// mercado) y a la derecha la estrella para marcarlo como favorito.
import { Jugador, M } from "../../components/ui.jsx";
import { Icono } from "../../components/Iconos.jsx";
import { displayName, formatMoney } from "../../lib/format.js";

// Línea de arriba: «David · 90.440.220 cláusula», «Tuyo», «En el mercado» o «Libre».
function cabecera(j, p) {
  if (p.dueno === j.me) return "Tuyo";
  if (p.dueno) return `${displayName(p.dueno)} · ${formatMoney(p.clausula)} cláusula`;
  return p.item ? "En el mercado" : "Libre";
}

export function FilaBuscador({ j, p, fav, onFav, onAbrir }) {
  return (
    <div className="fm">
      <span className="fm-cab">{cabecera(j, p)}</span>
      <div className="fm-fila">
        <Jugador p={p} onClick={onAbrir} right={<M v={p.valor} />} />
        <button type="button" className={`fm-fav ${fav ? "on" : ""}`} onClick={onFav} aria-pressed={fav} aria-label={fav ? "Quitar de favoritos" : "Marcar como favorito"}>
          <Icono n="estrella" t={20} />
        </button>
      </div>
    </div>
  );
}
