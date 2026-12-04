// Barra de saldo como en Mister: saldo actual, saldo futuro y deuda o puja máxima.
import { useJuego } from "../state/JuegoProvider.jsx";
import { fmtEuros } from "./dinero.jsx";

// Barra de dinero (como Mister): saldo actual, saldo futuro (pujas y ventas aceptadas) y puja máxima.
export function BarraSaldo() {
  const j = useJuego();
  if (!j?.miEquipo) return null;
  const cls = v => (v < 0 ? "neg" : "");
  return (
    <div className="barra-saldo" role="status" aria-label="Tu dinero">
      <div><b className={cls(j.miEquipo.saldo)}>{fmtEuros(j.miEquipo.saldo)}</b><span>Saldo actual</span></div>
      <div><b className={cls(j.saldoFuturo)}>{fmtEuros(j.saldoFuturo)}</b><span>Saldo futuro</span></div>
      <div><b>{fmtEuros(j.pujaMax)}</b><span>Puja máxima</span></div>
    </div>
  );
}
