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

  // Guarda (o quita, con null) tu foto, mostrando «Guardando…» y el error si falla.
  async function guardar(foto) {
    setEstado("subiendo");
    try { await j.acc.cambiarFoto(j.me, foto); setEstado(""); }
    catch (err) { setEstado(err.message || "No se pudo guardar la foto"); }
  }

  // Recorta y reduce la imagen elegida y la guarda como tu foto.
  async function elegir(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try { await guardar(await fotoDePerfil(file)); }
    catch (err) { setEstado(err.message); }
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
        {tiene && <button type="button" className="btn ghost" disabled={estado === "subiendo"} onClick={() => guardar(null)}>Quitar</button>}
      </div>
      {estado && estado !== "subiendo" && <p className="note err" role="alert">{estado}</p>}
    </Card>
  );
}
