// Campo para escribir el PIN, con botón para verlo u ocultarlo.
import { useState } from "react";

// Campo del PIN: al crear o unirte lo eliges; desde otro móvil lo escribes (como una contraseña).
export function CampoPin({ id, valor, cambiar, nuevo, etiqueta }) {
  const [ver, setVer] = useState(false);
  return (
    <>
      <label htmlFor={id}>{etiqueta || (nuevo ? "Crea tu PIN" : "Tu PIN")}</label>
      <div className="pin-campo">
        <input id={id} type={ver ? "text" : "password"} value={valor} onChange={e => cambiar(e.target.value.replace(/\s/g, ""))}
          maxLength={30} placeholder={nuevo ? "Mínimo 4 números o letras" : "••••"} autoComplete={nuevo ? "new-password" : "current-password"} />
        <button type="button" className="btn ghost sm" onClick={() => setVer(v => !v)} aria-label={ver ? "Ocultar PIN" : "Ver PIN"}>{ver ? "Ocultar" : "Ver"}</button>
      </div>
      {nuevo && <p className="note">Tu usuario es tu nombre y tu contraseña este PIN: te lo pedirá para entrar desde otro móvil. Nadie más lo ve.</p>}
    </>
  );
}
