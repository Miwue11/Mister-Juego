// Abrir el perfil de un jugador desde una hoja o una lista. La hoja se queda debajo y «atrás» vuelve a ella; dentro
// de otro perfil no se apila: el nuevo ocupa su sitio, porque la hoja desaparece con el perfil que la abrió.
import { useAbrirJugador, useSobreFicha } from "./pantallaJugador.js";

export function useAbrirDesdeHoja() {
  const abrir = useAbrirJugador();
  const sobreFicha = useSobreFicha();
  return id => abrir(id, null, { encima: !sobreFicha });
}
