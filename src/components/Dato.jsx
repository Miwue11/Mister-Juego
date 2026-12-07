// Dato suelto con su etiqueta encima (Saldo, Valor…).

export function Dato({ k, v, cls = "" }) {
  return <div className={`dato ${cls}`}><span className="k">{k}</span><span className="n">{v}</span></div>;
}
