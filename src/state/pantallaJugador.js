// Abrir la pantalla de un jugador desde cualquier parte de la app (mercado, equipo, clasificación, buscador).
import { createContext, useContext } from "react";

export const PantallaJugadorCtx = createContext(() => {});
// Devuelve abrir(id, accion?) para mostrar la pantalla de ese jugador; con accion ("pujar", "clausular"…)
// se abre ya con esa hoja.
export const useAbrirJugador = () => useContext(PantallaJugadorCtx);
// Verdadero dentro de la pantalla de un jugador: sus hojas (pujar, cláusula…) se abren por encima de ella.
export const SobreFichaCtx = createContext(false);
export const useSobreFicha = () => useContext(SobreFichaCtx);
