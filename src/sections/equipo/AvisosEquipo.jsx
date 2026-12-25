// Avisos encima del equipo: saldo en negativo, titulares lesionados y huecos que faltan en el once.
import { POS } from "../../../shared/reglas.js";
import { textoLesionados } from "../../lib/lesionados.js";

// Avisos con acción para arreglarlos. Los lesionados van en uno solo: «Cambiar» abre el primero (en el campo se ve cuáles son).
export function AvisosEquipo({ j, al, plantilla, porId, need, fija, onCambiar, goTo }) {
  // Puestos en los que no tienes jugadores suficientes para la formación elegida.
  const faltan = fija ? [] : [1, 2, 3, 4]
    .map(ps => [ps, need[ps] - plantilla.filter(x => x.pos === ps && !x.cedidoA).length])
    .filter(([, n]) => n > 0);
  const lesionados = fija ? [] : al.titulares.filter(id => porId[id]?.les);
  return (
    <>
      {j.miEquipo.saldo < 0 && <p className="note err">En negativo: ponte en positivo 1 h antes del primer partido o puntuarás 0.</p>}
      {lesionados.length > 0 && (
        <div className="aviso-accion les">
          <span><b>{textoLesionados(lesionados.map(id => porId[id]))}</b> en tu once</span>
          <button className="btn" onClick={() => onCambiar(lesionados[0])}>Cambiar</button>
        </div>
      )}
      {faltan.length > 0 && (
        <div className="aviso-accion">
          <span>Te faltan {faltan.map(([ps, n]) => `${n} ${POS[ps]}`).join(", ")} para tu {al.formacion}: cada hueco resta 4.</span>
          <div className="btns">{faltan.map(([ps]) => <button key={ps} className="btn sm" onClick={() => goTo("mercado", { pos: ps })}>Ver {POS[ps]} en el mercado</button>)}</div>
        </div>
      )}
    </>
  );
}
