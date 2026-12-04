// Foto de un jugador (FutbolFantasy o Mister) o el hueco si no hay.
import { useEffect, useState } from "react";
import { MISTER_CDN } from "../../config/constants.js";
import { useJuego } from "../../state/JuegoProvider.jsx";
import { cdn } from "./cdn.js";

// Foto del jugador: primero la de FutbolFantasy (la de esta temporada, con la camiseta actual);
// si no hay o falla, la de Mister; y si tampoco, el hueco.
export function Foto({ p, grande = false }) {
  const j = useJuego();
  const [fallos, setFallos] = useState(0);
  const ff = j?.fotos?.[p?.id];
  useEffect(() => setFallos(0), [p?.id, ff]);
  const urls = [
    ff ? (grande ? ff.replace("/thumb/150x150/", "/thumb/300x300/") : ff) : null,
    cdn(p?.f) || (p?.id ? `${MISTER_CDN}file/cdn-common/players/${encodeURIComponent(p.id)}.png` : null)
  ].filter(Boolean);
  const url = urls[fallos];
  if (!url) return <div className="ph" aria-hidden="true" />;
  // Las de FutbolFantasy son de medio cuerpo: se recortan a la cara dentro del círculo.
  if (ff && fallos === 0) return <span className="ph ph-ff"><img alt="" loading="lazy" width="150" height="150" src={url} onError={() => setFallos(f => f + 1)} /></span>;
  return <img className="ph" alt="" loading="lazy" width="150" height="150" src={url} onError={() => setFallos(f => f + 1)} />;
}
