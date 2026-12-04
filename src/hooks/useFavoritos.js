// Jugadores marcados con estrella en este móvil (como los favoritos de Mister). Se guardan en el
// navegador: si no se puede (modo privado), funcionan mientras la app esté abierta.
import { useState } from "react";

const KEY = "liguilla.favoritos";
const leer = () => { try { return new Set(JSON.parse(localStorage.getItem(KEY) || "[]")); } catch { return new Set(); } };
const guardar = s => { try { localStorage.setItem(KEY, JSON.stringify([...s])); } catch {} };

// [favoritos (Set de ids), alternar(id)] para marcar o desmarcar un jugador.
export function useFavoritos() {
  const [favs, setFavs] = useState(leer);
  const alternar = id => setFavs(prev => {
    const s = new Set(prev);
    s.has(String(id)) ? s.delete(String(id)) : s.add(String(id));
    guardar(s);
    return s;
  });
  return [favs, alternar];
}
