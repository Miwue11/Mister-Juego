// Todo lo que la app necesita del juego, en tiempo real. Reúne la sesión, las suscripciones y el valor derivado.
import { createContext, useContext, useMemo } from "react";
import { construirValor } from "./construirValor.js";
import { useDatosLiga } from "./useDatosLiga.js";
import { useSesionLiga } from "./useSesionLiga.js";

const Ctx = createContext(null);

export function JuegoProvider({ children }) {
  const ses = useSesionLiga();
  const datos = useDatosLiga(ses.uid, ses.codigo, ses.liga);
  // Se recalcula solo si cambia alguna pieza de la sesión o de los datos (todas estables entre renders).
  const value = useMemo(() => construirValor(ses, datos), [...Object.values(ses), ...Object.values(datos)]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

// Acceso al estado del juego desde cualquier componente.
export const useJuego = () => useContext(Ctx);
