// Segundos que faltan para poder volver a probar el PIN de un nombre; se actualiza solo hasta llegar a 0.
import { useEffect, useState } from "react";
import { segundosQueQuedan } from "../lib/esperaPin.js";
import { finEspera } from "../services/esperaPin.js";

export function useCuentaAtras(codigo, nombre) {
  const quedan = () => segundosQueQuedan(finEspera(codigo, nombre), Date.now());
  const [, pintar] = useState(0);
  useEffect(() => {
    const t = setInterval(() => pintar(quedan()), 250);
    return () => clearInterval(t);
  }, [codigo, nombre]);
  return quedan();
}
