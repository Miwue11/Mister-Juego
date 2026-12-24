// Hoja «Filtros» del mercado: precio, quién vende y orden. Se aplica al tocar; el botón de abajo dice
// cuántos jugadores quedan y cierra.
import { Hoja } from "../../components/ui.jsx";
import { ORDEN_M } from "./orden.js";
import { ORIGENES, PRECIOS } from "./filtros.js";

// Un grupo con su título y sus opciones en chips: ops = [[valor, etiqueta]].
const Grupo = ({ titulo, ops, sel, setSel }) => (
  <div className="filtro-grupo" role="group" aria-label={titulo}>
    <h3>{titulo}</h3>
    <div className="chips">
      {ops.map(([v, l]) => <button key={v} type="button" className={`chip-f ${sel === v ? "on" : ""}`} aria-pressed={sel === v} onClick={() => setSel(v)}>{l}</button>)}
    </div>
  </div>
);

// Filtros y orden de la lista del mercado.
export function HojaFiltros({ precio, setPrecio, origen, setOrigen, orden, setOrden, activos, quitar, cuantos, onClose }) {
  return (
    <Hoja title="Filtros" onClose={onClose}>
      <Grupo titulo="Precio" ops={PRECIOS.map(([l], i) => [i, l])} sel={precio} setSel={setPrecio} />
      <Grupo titulo="Vende" ops={ORIGENES.map(([l], i) => [i, l])} sel={origen} setSel={setOrigen} />
      <Grupo titulo="Ordenar por" ops={Object.entries(ORDEN_M).map(([k, [l]]) => [k, l])} sel={orden} setSel={setOrden} />
      <button type="button" className="btn ok cta" onClick={onClose}>{cuantos === 1 ? "Ver 1 jugador" : `Ver ${cuantos} jugadores`}</button>
      {activos > 0 && <button type="button" className="btn ghost cta2" onClick={quitar}>Quitar filtros</button>}
    </Hoja>
  );
}
