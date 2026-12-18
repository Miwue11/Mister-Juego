// Listas largas por tramos: se pintan los primeros y, al acercarse al final (un marcador invisible
// entra en pantalla), se añaden más. Sin librerías: IntersectionObserver.
import { useEffect, useRef, useState } from "react";

// cuantos: cuántos pintar; marcador: ref para el elemento del final; reinicia al cambiar `clave`.
export function useTramos(total, paso = 40, clave = "") {
  const [cuantos, setCuantos] = useState(paso);
  const marcador = useRef(null);
  useEffect(() => setCuantos(paso), [clave, paso]);
  useEffect(() => {
    const el = marcador.current;
    if (!el || cuantos >= total || typeof IntersectionObserver === "undefined") return;
    const obs = new IntersectionObserver(e => { if (e[0].isIntersecting) setCuantos(c => c + paso); }, { rootMargin: "600px 0px" });
    obs.observe(el);
    return () => obs.disconnect();
  }, [cuantos, total, paso]);
  return { cuantos, marcador, hayMas: cuantos < total, mas: () => setCuantos(c => c + paso) };
}
