// Cabecera del mercado: cuenta atrás del cierre y aviso de ofertas recibidas.
import { useState } from "react";
import { Cuenta } from "../../components/ui.jsx";
import { OfertasRecibidas } from "./OfertasRecibidas.jsx";

// Cuenta atrás del cierre y aviso de ofertas recibidas (verOfertas: se entra con su hoja ya abierta, desde Inicio).
export function Resumen({ j, verOfertas }) {
  const [ver, setVer] = useState(!!verOfertas);
  const n = j.ofertasRecibidas;
  return (
    <>
      <div className="cierre-fila"><span className="sub">Pujas hasta dentro de</span><b><Cuenta hasta={j.mercado?.cierre} /></b></div>
      {j.me && (n > 0 || j.misVentas.length > 0) && (
        <button type="button" className="ofertas-banner" onClick={() => setVer(true)}>
          <span>{n > 0 ? `${n} oferta${n === 1 ? "" : "s"} recibida${n === 1 ? "" : "s"}` : `${j.misVentas.length} en venta`}</span><span aria-hidden="true">→</span>
        </button>
      )}
      {ver && <OfertasRecibidas j={j} onClose={() => setVer(false)} />}
    </>
  );
}
