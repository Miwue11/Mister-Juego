// Portada: sin liga → Crear o Unirse (y tus ligas); con liga sin arrancar → sala de espera con el código;
// con liga borrada o que estás abandonando → aviso de que se está haciendo.
import { useJuego } from "../../state/JuegoProvider.jsx";
import { Bienvenida } from "./Bienvenida.jsx";
import { Despedida } from "./Despedida.jsx";
import { Sala } from "./Sala.jsx";

// Portada o sala de espera, según haya liga elegida.
export function Landing() {
  const j = useJuego();
  if (!(j.codigo && j.liga && j.me)) return <Bienvenida j={j} />;
  if (j.configRaw?.estado === "borrar") return <Despedida j={j} texto="Esta liga se está borrando. En unos minutos desaparece del todo." />;
  if (j.saliendo) return <Despedida j={j} texto="Estás saliendo de esta liga. En unos minutos dejas de estar en ella." />;
  return <Sala j={j} />;
}
