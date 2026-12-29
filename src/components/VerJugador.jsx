// Nombre o foto de un jugador que, al tocarlo, abre su perfil. Si ya no está en la lista de jugadores, solo se ve.
import { useAbrirDesdeHoja } from "../state/useAbrirDesdeHoja.js";
import { useJuego } from "../state/JuegoProvider.jsx";

export function VerJugador({ id, className, label, children }) {
  const j = useJuego();
  const abrir = useAbrirDesdeHoja();
  if (!j.porId?.[id]) return <span className={className}>{children}</span>;
  return <button type="button" className={`ver-jugador ${className || "suelto"}`} aria-label={label} onClick={() => abrir(id)}>{children}</button>;
}
