// Abrir la pantalla de un jugador desde cualquier parte de la app (mercado, equipo, clasificación, buscador).
import { createContext, useContext } from "react";

export const PantallaJugadorCtx = createContext(() => {});
// Devuelve abrir(id) para mostrar la pantalla de ese jugador.
export const useAbrirJugador = () => useContext(PantallaJugadorCtx);
