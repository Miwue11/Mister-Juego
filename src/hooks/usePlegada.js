// ¿Has bajado un poco la página? Sirve para encoger la barra superior.
import { useEffect, useState } from "react";

export function usePlegada(umbral = 12) {
  const [plegada, setPlegada] = useState(false);
  useEffect(() => {
    const f = () => setPlegada(window.scrollY > umbral);
    window.addEventListener("scroll", f, { passive: true });
    return () => window.removeEventListener("scroll", f);
  }, [umbral]);
  return plegada;
}
