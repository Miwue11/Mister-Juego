// Cara de un jugador: su dibujo según la forma; si no tiene, la foto (FutbolFantasy o Mister) o el hueco.
import { useEffect, useState } from "react";
import { MISTER_CDN } from "../../config/constants.js";
import { useJuego } from "../../state/JuegoProvider.jsx";
import { caraDe } from "./cara.js";
import { cdn } from "./cdn.js";

const ROTULOS = { forma: "En buena forma", normal: "", mala: "En mala racha" };

// Primero el dibujo; si no hay o falla, la foto de FutbolFantasy (la de esta temporada); luego la de Mister;
// y si tampoco, el hueco.
export function Foto({ p, grande = false }) {
  const j = useJuego();
  const [fallos, setFallos] = useState(0);
  const ff = j?.fotos?.[p?.id];
  const dibujo = caraDe(p);
  useEffect(() => setFallos(0), [p?.id, ff, dibujo?.url]);
  const fotoFf = ff ? (grande ? ff.replace("/thumb/150x150/", "/thumb/300x300/") : ff) : null;
  const urls = [
    dibujo?.url,
    fotoFf,
    cdn(p?.f) || (p?.id ? `${MISTER_CDN}file/cdn-common/players/${encodeURIComponent(p.id)}.png` : null)
  ].filter(Boolean);
  const url = urls[fallos];
  if (!url) return <div className="ph" aria-hidden="true" />;
  if (url === dibujo?.url) return <img className={`ph cara cara-${dibujo.estado}`} alt={ROTULOS[dibujo.estado]} loading="lazy" width="320" height="320" src={url} onError={() => setFallos(f => f + 1)} />;
  // Las de FutbolFantasy son de medio cuerpo: se recortan a la cara dentro del círculo.
  if (url === fotoFf) return <span className="ph ph-ff"><img alt="" loading="lazy" width="150" height="150" src={url} onError={() => setFallos(f => f + 1)} /></span>;
  return <img className="ph" alt="" loading="lazy" width="150" height="150" src={url} onError={() => setFallos(f => f + 1)} />;
}
