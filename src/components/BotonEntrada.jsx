// Botón con forma de entrada de fútbol (portada y Mis ligas): cuerpo con el texto y matriz con su icono,
// separados por una línea de corte. «principal» lo pinta en cobre (la acción recomendada).
import { Icono } from "./Iconos.jsx";

export function BotonEntrada({ titulo, texto, icono, principal = false, onClick }) {
  return (
    <button className={`entrada-btn ${principal ? "crear" : ""}`} onClick={onClick}>
      <span className="entrada-cuerpo"><b>{titulo}</b><small>{texto}</small></span>
      <span className="entrada-matriz" aria-hidden="true"><Icono n={icono} t="22px" /></span>
    </button>
  );
}
