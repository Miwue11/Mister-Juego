// Escudo de un equipo de LaLiga.
import { useEffect, useState } from "react";
import { MISTER_CDN } from "../../config/constants.js";
import { useJuego } from "../../state/JuegoProvider.jsx";
import { cdn } from "./cdn.js";

// Escudo del equipo: el de la tabla de LaLiga que guarda la app de cláusulas (jornada/laliga) y, si no, el del CDN de Mister.
export function Escudo({ eq, esc, size = 18 }) {
  const j = useJuego();
  const [bad, setBad] = useState(false);
  const tabla = j?.laliga?.equipos?.[eq]?.escudo;
  const url = cdn(esc) || (typeof tabla === "string" && tabla.startsWith("https://") ? tabla : null) || (eq ? `${MISTER_CDN}file/cdn-common/teams/${eq}.png` : null);
  useEffect(() => setBad(false), [url]);
  if (!url || bad) return null;
  return <img className="crest" alt="" width={size} height={size} src={url} onError={() => setBad(true)} />;
}
