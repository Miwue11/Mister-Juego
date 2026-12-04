// Los que no están en el once: banquillo y fuera (si la liga tiene suplentes) o todos como reservas.
import { MAX_BANQUILLO } from "../../../shared/reglas.js";

export function Reservas({ conSuplentes, banquillo, resto, enOnce, total, fila }) {
  if (!conSuplentes) return (
    <>
      <h3><span>Reservas</span><span>{total - enOnce}</span></h3>
      <p className="note">Sin suplentes automáticos: solo puntúa el once.</p>
      {[...banquillo, ...resto].map(fila)}
    </>
  );
  return (
    <>
      <h3><span>Banquillo</span><span>{banquillo.length}/{MAX_BANQUILLO}</span></h3>
      {banquillo.map(fila)}
      {resto.length > 0 && <h3><span>Fuera</span><span>{resto.length}</span></h3>}
      {resto.map(fila)}
    </>
  );
}
