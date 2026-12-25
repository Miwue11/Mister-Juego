// Flecha de cambio bajo una jornada: verde hacia arriba si salió del banquillo, roja hacia abajo si era titular y lo cambiaron.
import { Icono } from "./Iconos.jsx";

export const TEXTO_CAMBIO = { entra: "Entró desde el banquillo", cambiado: "Titular, fue cambiado" };

export function FlechaCambio({ cambio }) {
  if (!cambio) return null;
  return <span className={`cambio ${cambio}`} title={TEXTO_CAMBIO[cambio]}><Icono n={cambio === "entra" ? "arriba" : "abajo"} /></span>;
}
