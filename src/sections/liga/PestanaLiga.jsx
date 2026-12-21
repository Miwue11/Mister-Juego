// Pestaña «Liga» de Liga: la liga, tus movimientos de dinero y las reglas.
import { TuLiga } from "./TuLiga.jsx";
import { Movimientos } from "./Movimientos.jsx";
import { Reglas } from "./Reglas.jsx";

export function PestanaLiga({ j, goTo }) {
  return (
    <>
      <TuLiga j={j} goTo={goTo} />
      <Movimientos j={j} />
      <Reglas j={j} />
    </>
  );
}
