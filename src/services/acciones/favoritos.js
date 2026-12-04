// Jugadores favoritos de cada miembro (juegoFavoritos/{nombre}.ids): los ve solo él y el árbitro le
// avisa cuando uno sale al mercado.
import { setDoc } from "firebase/firestore";
import { db } from "../../config/firebase.js";

export const MAX_FAVORITOS = 100;

// Acciones de favoritos, con los ayudantes de la liga (c).
export function accionesFavoritos(c) {
  // Marca o desmarca un jugador; actuales es el Set de favoritos que tienes ahora.
  async function alternarFavorito(me, id, actuales) {
    const s = new Set(actuales);
    s.has(String(id)) ? s.delete(String(id)) : s.add(String(id));
    return setDoc(c.doc(db, "juegoFavoritos", me), { ids: [...s].slice(0, MAX_FAVORITOS) });
  }
  return { alternarFavorito };
}
