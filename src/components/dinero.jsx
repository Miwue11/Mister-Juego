// Dinero y tiempo: cifras en millones, cuenta atrás, datos sueltos y la barra de saldo de abajo.
import { useEffect, useState } from "react";
import { formatMillions } from "../lib/format.js";

// Hora actual que se refresca cada «cada» ms (para cuentas atrás).
export function useAhora(cada = 1000) {
  const [t, setT] = useState(Date.now());
  useEffect(() => { const i = setInterval(() => setT(Date.now()), cada); return () => clearInterval(i); }, [cada]);
  return t;
}

// Cantidad en millones con cifras tabulares («12,4 M»).
export const M = ({ v }) => <b className="mono">{formatMillions(v)}</b>;

// Euros con separador de miles («1.250.000»).
export const fmtEuros = v => Math.round(+v || 0).toLocaleString("es-ES");
