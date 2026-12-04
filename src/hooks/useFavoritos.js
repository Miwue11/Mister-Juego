// Tus jugadores favoritos en la liga y cómo marcar o desmarcar uno. Se guardan en la base de datos
// (juegoFavoritos/{tu nombre}) para que el árbitro te avise cuando salgan al mercado.
import { useJuego } from "../state/JuegoProvider.jsx";

// [favoritos (Set de ids), alternar(id)].
export function useFavoritos() {
  const j = useJuego();
  const favs = j?.favoritos || new Set();
  const alternar = id => j?.me && j.acc.alternarFavorito(j.me, id, favs);
  return [favs, alternar];
}
