// Cuenta atrás hasta una hora («3 h 20 min»).
import { useAhora } from "./dinero.jsx";

export function Cuenta({ hasta }) {
  const ahora = useAhora();
  const s = Math.max(0, Math.round((hasta - ahora) / 1000));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60;
  if (!hasta) return null;
  if (s === 0) return <span>cerrando…</span>;
  return <span className="mono">{h ? `${h} h ` : ""}{m} min{h ? "" : ` ${x} s`}</span>;
}
