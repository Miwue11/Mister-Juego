// Campo para escribir el PIN, con botón para verlo u ocultarlo.
import { useState } from "react";
import { PIN_MIN } from "../services/ligas.js";

// Campo del PIN: al crear o unirte lo eliges; desde otro móvil lo escribes (como una contraseña).
// crea: se está eligiendo un PIN nuevo (avisa si es corto); al entrar con uno ya creado no se avisa, por si es antiguo.
export function CampoPin({ id, valor, cambiar, nuevo, etiqueta, crea = nuevo }) {
  const [ver, setVer] = useState(false);
  const corto = crea && valor.length > 0 && valor.length < PIN_MIN;
  return (
    <>
      <label htmlFor={id}>{etiqueta || (nuevo ? "Crea tu PIN" : "Tu PIN")}</label>
      <div className="pin-campo">
        <input id={id} type={ver ? "text" : "password"} value={valor} onChange={e => cambiar(e.target.value.replace(/\s/g, ""))}
          maxLength={30} placeholder={nuevo ? `Mínimo ${PIN_MIN} números o letras` : "••••"} autoComplete={nuevo ? "new-password" : "current-password"} />
        <button type="button" className="btn ghost sm" onClick={() => setVer(v => !v)} aria-label={ver ? "Ocultar PIN" : "Ver PIN"}>{ver ? "Ocultar" : "Ver"}</button>
      </div>
      {corto && <p className="note err" role="alert">Faltan {PIN_MIN - valor.length} caracteres: el PIN necesita al menos {PIN_MIN}</p>}
    </>
  );
}
