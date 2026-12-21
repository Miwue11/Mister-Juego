// Texto del estado médico dentro de la ficha del jugador: «Lesionado: …» con cruz o «En duda: …» con interrogante.
import { tipoLesion } from "../../../shared/reglas.js";
import { Icono } from "../Iconos.jsx";

export function TextoLesion({ texto }) {
  const tipo = tipoLesion(texto) || "lesion";
  return <span className={`les-t ${tipo}`}><Icono n={tipo} /> {tipo === "duda" ? "En duda" : "Lesionado"}: {texto}</span>;
}
