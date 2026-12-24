// Sección «Mercado»: pestañas Mercado (jugadores a la venta y pujas) y Rivales (equipos de los demás).
import { useState } from "react";
import { Segmented } from "../../components/Segmented.jsx";
import { BarraSaldo } from "../../components/ui.jsx";
import { useJuego } from "../../state/JuegoProvider.jsx";
import { ListaMercado } from "./ListaMercado.jsx";
import { Rivales } from "./Rivales.jsx";

// Pestañas Mercado y Rivales con la barra de saldo abajo.
export function Mercado({ params = {} }) {
  const j = useJuego();
  const [vista, setVista] = useState(params.vista || "mercado");
  return (
    <>
      <Segmented options={[{ value: "mercado", label: "Mercado" }, { value: "rivales", label: "Rivales" }]} value={vista} onChange={setVista} />
      {vista === "mercado" ? <ListaMercado j={j} posInicial={params.pos || 0} verOfertas={!!params.ofertas} /> : <Rivales j={j} />}
      <BarraSaldo />
    </>
  );
}
