// Hoja que se abre al tocar un jugador de tu alineación: enseña los demás de su puesto para cambiarlo
// con uno (titular ↔ banquillo ↔ fuera) de un toque, y debajo capitán, quitar y la ficha completa.
import { Hoja, Jugador, M } from "../../components/ui.jsx";
import { POS } from "../../../shared/reglas.js";
import { PAPEL, opcionesCambio } from "./papeles.js";

// Etiqueta del papel (Titular / Banquillo / Fuera).
const Papel = ({ rol }) => <span className={`tag ${PAPEL[rol].cls}`}>{PAPEL[rol].texto}</span>;

// Hoja de cambios de un jugador.
export function HojaIntercambio({ j, p, ed, onFicha, onClose }) {
  const { plantilla, rol, al, acciones } = ed;
  const mio = rol(p.id);
  // Con un titular solo tiene sentido cambiarlo por quien no lo es; con un suplente o de fuera, por cualquiera.
  const opciones = opcionesCambio(plantilla, p.pos, p.id, rol).filter(o => !(mio === "titular" && o.rol === "titular"));
  const hecho = fn => () => { fn(); onClose(); };

  return (
    <Hoja title={`Cambiar ${POS[p.pos].toLowerCase()}`} onClose={onClose}>
      <Jugador p={p} className="cambio-actual" sub={<Papel rol={mio} />} right={<M v={p.valor} />} onClick={onFicha} />
      <h3 className="cambio-h">{opciones.length ? (mio === "titular" ? "Elige quién entra" : "Elige por quién cambiarlo") : `No tienes más ${POS[p.pos].toLowerCase()}s`}</h3>
      {opciones.map(o => (
        <Jugador key={o.p.id} p={o.p} sub={<Papel rol={o.rol} />} onClick={hecho(() => acciones.intercambiar(p.id, o.p.id))}
          right={<span className="cambio-flecha" aria-hidden="true">⇄</span>} />
      ))}
      {!opciones.length && <p className="note">Busca en el mercado para tener recambio.</p>}
      <div className="btns">
        {mio === "titular" && j.config.capitan && al.capitan !== p.id && <button className="btn ghost" onClick={hecho(() => acciones.capitan(p.id))}>Hacer capitán</button>}
        {mio === "fuera" && <button className="btn ok" onClick={hecho(() => acciones.titular(p.id))}>Al once</button>}
        {mio !== "banquillo" && j.config.suplentes && <button className="btn ghost" onClick={hecho(() => acciones.suplente(p.id))}>Al banquillo</button>}
        {mio !== "fuera" && <button className="btn ghost" onClick={hecho(() => acciones.fuera(p.id))}>Quitar</button>}
        <button className="btn ghost" onClick={onFicha}>Ficha, cláusula y venta</button>
      </div>
    </Hoja>
  );
}
