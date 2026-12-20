// Franja fija que avisa de que algunos datos no se pueden leer (para no confundir «no hay datos» con «no se leen»).
import { useHayFallos } from "../state/fallosLectura.js";

export function AvisoLectura() {
  if (!useHayFallos()) return null;
  return <div className="aviso-lectura" role="alert">No se pueden leer algunos datos. Lo que ves puede estar incompleto: revisa la conexión y tira para recargar.</div>;
}
