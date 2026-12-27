// Un jugador del buscador como en Mister: arriba de quién es y su cláusula (o si está en el mercado) y a la derecha la estrella para marcarlo como favorito.
import { Jugador, M } from "../../components/ui.jsx";
import { Icono } from "../../components/Iconos.jsx";
import { displayName, formatMoney } from "../../lib/format.js";

// Línea de arriba: «David, 90.440.220 cláusula», «Tuyo» o «En el mercado»; libre no lleva línea.
function cabecera(j, p) {
  if (p.dueno === j.me) return "Tuyo";
  if (p.dueno) return `${displayName(p.dueno)}, ${formatMoney(p.clausula)} cláusula`;
  return p.item ? "En el mercado" : null;
}

export function FilaBuscador({ j, p, fav, onFav, onAbrir }) {
  return (
    <div className="fm">
      {cabecera(j, p) && <span className="fm-cab">{cabecera(j, p)}</span>}
      <div className="fm-fila">
        <Jugador p={p} tipo="columnas" onClick={onAbrir} right={<M v={p.valor} />} />
        <button type="button" className={`fm-fav ${fav ? "on" : ""}`} onClick={onFav} aria-pressed={fav} aria-label={fav ? `Quitar a ${p.n} de favoritos` : `Marcar a ${p.n} como favorito`}>
          <Icono n="estrella" t={20} />
        </button>
      </div>
    </div>
  );
}
