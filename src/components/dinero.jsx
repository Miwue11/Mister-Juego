// Dinero y tiempo: cifras en millones, cuenta atrás, datos sueltos y la barra de saldo de abajo.
import { useEffect, useState } from "react";
import { formatMillions } from "../lib/format.js";

// Hora actual que se refresca cada «cada» ms (para cuentas atrás).
export function useAhora(cada = 1000) {
  const [t, setT] = useState(Date.now());
  useEffect(() => { const i = setInterval(() => setT(Date.now()), cada); return () => clearInterval(i); }, [cada]);
  return t;
}

// Cuenta atrás hasta una hora («3 h 20 min»).
export function Cuenta({ hasta }) {
  const ahora = useAhora();
  const s = Math.max(0, Math.round((hasta - ahora) / 1000));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60;
  if (!hasta) return null;
  if (s === 0) return <span>cerrando…</span>;
  return <span className="mono">{h ? `${h} h ` : ""}{m} min{h ? "" : ` ${x} s`}</span>;
}

// Cantidad en millones con cifras tabulares («12,4 M»).
export const M = ({ v }) => <b className="mono">{formatMillions(v)}</b>;

// Dato suelto con su etiqueta encima (Saldo, Valor…).
export function Dato({ k, v, cls = "" }) {
  return <div className={`dato ${cls}`}><span className="k">{k}</span><span className="n">{v}</span></div>;
}

// Euros con separador de miles («1.250.000»).
export const fmtEuros = v => Math.round(+v || 0).toLocaleString("es-ES");
