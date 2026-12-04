// Tarjeta «Tu perfil»: tu foto en la liga (la ven todos en la clasificación, el inicio y el tablón).
import { useRef, useState } from "react";
import { Card } from "../../components/Card.jsx";
import { Avatar } from "../../components/Avatar.jsx";
import { displayName } from "../../lib/format.js";
import { fotoDePerfil } from "../../lib/imagen.js";

export function TuPerfil({ j }) {
  const input = useRef(null);
  const [estado, setEstado] = useState("");   // "", "subiendo" o el error
  const tiene = !!j.fotosMiembros?.[j.me];

  // Recorta y reduce la imagen elegida y la guarda como tu foto.
  async function elegir(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setEstado("subiendo");
    try { await j.acc.cambiarFoto(j.me, await fotoDePerfil(file)); setEstado(""); }
    catch (err) { setEstado(err.message || "No se pudo guardar la foto"); }
  }

  return (
    <Card title="Tu perfil">
      <div className="perfil">
        <span className="perfil-av"><Avatar m={j.me} /></span>
        <span className="perfil-nom">{displayName(j.me)}</span>
      </div>
      <input ref={input} type="file" accept="image/*" hidden onChange={elegir} />
      <div className="row" style={{ gap: 8 }}>
        <button type="button" className="btn" disabled={estado === "subiendo"} onClick={() => input.current?.click()}>
          {estado === "subiendo" ? "Guardando…" : tiene ? "Cambiar foto" : "Subir foto"}
        </button>
        {tiene && <button type="button" className="btn ghost" onClick={() => j.acc.cambiarFoto(j.me, null)}>Quitar</button>}
      </div>
      {estado && estado !== "subiendo" && <p className="note err" role="alert">{estado}</p>}
    </Card>
  );
}
