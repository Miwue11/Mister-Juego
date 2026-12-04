// Estrella del perfil de un jugador: lo marca como favorito y el árbitro te avisa cuando salga al mercado.
import { Icono } from "../../components/Iconos.jsx";
import { useFavoritos } from "../../hooks/useFavoritos.js";

export function BotonFavorito({ id }) {
  const [favs, alternar] = useFavoritos();
  const on = favs.has(String(id));
  return (
    <button type="button" className={`pj-fav ${on ? "on" : ""}`} onClick={() => alternar(id)} aria-pressed={on}
      aria-label={on ? "Quitar de favoritos" : "Marcar como favorito: te avisamos cuando salga al mercado"}>
      <Icono n="estrella" t={22} />
    </button>
  );
}
