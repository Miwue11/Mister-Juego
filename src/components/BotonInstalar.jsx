// Botón «Instalar en tu móvil»: abre la hoja con los pasos (y no sale si la app ya está instalada).
import { useState } from "react";
import { Instalar, yaInstalada } from "./Instalar.jsx";

export function BotonInstalar({ className = "", children, onClick }) {
  const [abierto, setAbierto] = useState(false);
  if (yaInstalada()) return null;
  return (
    <>
      <button className={className} onClick={() => { onClick?.(); setAbierto(true); }}>{children || "Instalar en tu móvil"}</button>
      {abierto && <Instalar onClose={() => setAbierto(false)} />}
    </>
  );
}
