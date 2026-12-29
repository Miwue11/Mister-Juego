// Crónica de una jornada como el programa de un partido (banda de césped arriba y cromos sobre papel): quién gana, el fichaje de la semana, el banquillazo, el capitán
// gafado y quién sube o baja, con un botón para mandarla al grupo como imagen.
import { useState } from "react";
import { Icono, trazoIcono } from "../Iconos.jsx";
import { escudoSvg } from "./escudoSvg.js";
import { EnlaceMiembro } from "../VerEquipo.jsx";
import { nombreCorto } from "../../lib/format.js";
import { lineasCronica } from "../../lib/cronica/lineas.js";
import { imagenCronica } from "../../lib/cronica/imagen.js";
import { compartirImagen } from "../../lib/compartir.js";
import { useAccion } from "../../hooks/useAccion.js";

// Nombre corto de un jugador por su id (o «?» si ya no está en el pool).
const nombreDe = j => id => nombreCorto(j.porId[id]?.n || "?");

// c: la crónica (shared/reglas/cronica.js).
export function Cronica({ j, c }) {
  const run = useAccion();
  const [haciendo, setHaciendo] = useState(false);
  const lineas = lineasCronica(c, nombreDe(j));
  if (!lineas.length) return null;
  const compartir = () => run(async () => {
    setHaciendo(true);
    try {
      const blob = await imagenCronica({ liga: j.liga?.nombre, numero: c.numero, lineas, trazos: trazoIcono, escudoSvg: await escudoSvg().catch(() => null) });
      return await compartirImagen(blob, `jornada-${c.numero}.png`, `Jornada ${c.numero} de ${j.liga?.nombre || "La Liguilla"}`);
    } finally { setHaciendo(false); }
  }, r => (r === "descargada" ? "Imagen descargada" : r === "compartida" ? "Crónica compartida" : null));
  return (
    <section className="cronica" aria-label={`Crónica de la jornada ${c.numero}`}>
      <header><span className="cronica-k">Crónica</span><b>Jornada {c.numero}</b></header>
      <ul>
        {lineas.map(l => (
          <li key={l.clave} data-tono={l.tono}>
            <Icono n={l.icono} t={20} />
            <span className="cronica-t"><small>{l.k}</small><span><EnlaceMiembro m={l.quien} n={c.numero} /> {l.v}</span></span>
          </li>
        ))}
      </ul>
      <button className="btn ok" disabled={haciendo} onClick={compartir}>{haciendo ? "Preparando…" : "Compartir"}</button>
    </section>
  );
}
