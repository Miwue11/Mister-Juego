// Pestaña «Admin» de Liga: opciones, PIN olvidados y, aparte y al final, las acciones que no se pueden deshacer.
import { BorrarLiga } from "../../components/BorrarLiga.jsx";
import { OpcionesLiga } from "../../components/liga/Opciones.jsx";
import { CerrarLiga } from "./CerrarLiga.jsx";
import { ReiniciarPins } from "./ReiniciarPins.jsx";

export function PestanaAdmin({ j }) {
  return (
    <>
      <OpcionesLiga j={j} />
      <ReiniciarPins j={j} />
      <h2 className="zona-peligro">Zona peligrosa</h2>
      <CerrarLiga j={j} />
      <BorrarLiga j={j} />
    </>
  );
}
