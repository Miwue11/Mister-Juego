// Cabecera de la pantalla de un jugador, como la de Mister: escudo y puesto, nombre pequeño, apellido grande y foto.
import { Escudo, Foto, PosTag } from "../../components/ui.jsx";
import { partesNombre } from "./datos.js";

// Cabecera con la foto a la derecha.
export function Cabecera({ p }) {
  const [nombre, apellido] = partesNombre(p.n);
  return (
    <header className="pj-cab">
      <div className="pj-id">
        <span className="pj-chips"><Escudo eq={p.eq} esc={p.esc} size={28} /><PosTag pos={p.pos} /></span>
        {nombre && <span className="pj-nombre">{nombre}</span>}
        <h2 className="pj-apellido">{apellido}</h2>
      </div>
      <span className="pj-foto"><Foto p={p} grande /></span>
    </header>
  );
}
