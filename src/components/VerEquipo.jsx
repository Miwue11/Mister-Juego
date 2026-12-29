// Un nombre (o una fila) de un miembro que, al tocarlo, abre su equipo. Quien ya no juega se queda como texto.
import { useState } from "react";
import { HojaEquipo } from "../sections/tabla/HojaEquipo.jsx";
import { useJuego } from "../state/JuegoProvider.jsx";
import { Miembro } from "./jugador/etiquetas.jsx";

// `n`: jornada en la que se abre (por defecto, la actual). Sin `className` es un texto suelto, con zona de toque ampliada.
export function VerEquipo({ m, n, className, style, children }) {
  const j = useJuego();
  const [ver, setVer] = useState(false);
  if (!j.equipos?.[m]?.inicio) return <span className={className} style={style}>{children}</span>;
  return (
    <>
      <button type="button" className={`ver-equipo ${className || "suelto"}`} style={style} onClick={() => setVer(true)}>{children}</button>
      {ver && <HojaEquipo m={m} n={n} onClose={() => setVer(false)} />}
    </>
  );
}

// La etiqueta de color del miembro, tocable.
export const EnlaceMiembro = ({ m, n }) => <VerEquipo m={m} n={n}><Miembro m={m} /></VerEquipo>;
