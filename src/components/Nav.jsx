// Barra de pestañas abajo (zona del pulgar): las cinco secciones principales y «Más», que abre Mis ligas, Tablón, Votos y Liga.
import { useState } from "react";
import { ETIQUETA_BARRA, I, MAS, PRINCIPALES, seccionDe } from "../lib/navegacion.js";
import { IconoNav } from "./IconoNav.jsx";
import { MenuMas } from "./MenuMas.jsx";

// Barra de abajo en el móvil: cinco secciones y «Más».
export function Nav({ tab, setTab, avisos = {} }) {
  const [mas, setMas] = useState(false);
  tab = seccionDe(tab);
  const enMas = MAS.some(([id]) => id === tab);
  const novedades = MAS.filter(([id]) => avisos[id]).length;
  return (
    <>
      <nav className="bnav" aria-label="Secciones">
        {PRINCIPALES.map(([id, l]) => (
          <button key={id} className={tab === id ? "on" : ""} aria-current={tab === id ? "page" : undefined} onClick={() => setTab(id)}>
            <IconoNav d={I[id]} /><span>{ETIQUETA_BARRA[id] || l}</span>{avisos[id] ? <span className="punto" /> : null}
          </button>
        ))}
        <button className={enMas ? "on" : ""} aria-haspopup="dialog" aria-expanded={mas} aria-label={novedades ? `Más, ${novedades} novedad${novedades === 1 ? "" : "es"}` : "Más"} onClick={() => setMas(true)}>
          <IconoNav d={I.mas} /><span>Más</span>{novedades ? <span className="punto" /> : null}
        </button>
      </nav>
      {mas && <MenuMas tab={tab} setTab={setTab} avisos={avisos} onClose={() => setMas(false)} />}
    </>
  );
}
