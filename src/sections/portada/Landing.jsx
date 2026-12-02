// Portada: sin liga → Crear o Unirse (y tus ligas); con liga sin arrancar → sala de espera con el código.
import { useJuego } from "../../state/JuegoProvider.jsx";
import { Bienvenida } from "./Bienvenida.jsx";
import { Sala } from "./Sala.jsx";

export function Landing() {
  const j = useJuego();
  if (j.codigo && j.liga && j.me) return <Sala j={j} />;
  return <Bienvenida j={j} />;
}
