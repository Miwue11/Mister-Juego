// Menú «Más» de la barra de abajo: Mis ligas, Tablón, Votos y Liga en una hoja, con el aviso de novedades de cada una.
import { useState } from "react";
import { Hoja } from "./hoja.jsx";
import { Instalar, yaInstalada } from "./Instalar.jsx";
import { IM, MAS } from "../lib/navegacion.js";
import { IconoNav } from "./IconoNav.jsx";

export function MenuMas({ tab, setTab, avisos = {}, onClose }) {
  const [instalar, setInstalar] = useState(false);
  const ir = id => { setTab(id); onClose(); };
  if (instalar) return <Instalar onClose={onClose} />;
  return (
    <Hoja title="Más" onClose={onClose}>
      <nav className="mas-lista" aria-label="Más secciones">
        {MAS.map(([id, l]) => (
          <button key={id} className={tab === id ? "on" : ""} aria-current={tab === id ? "page" : undefined} onClick={() => ir(id)}>
            <IconoNav d={IM[id]} /><span>{l}</span>{avisos[id] ? <span className="punto" aria-label="novedades" /> : null}
          </button>
        ))}
        {!yaInstalada() && (
          <button onClick={() => setInstalar(true)}>
            <IconoNav d="M12 3v12m0 0-4-4m4 4 4-4M7 21h10a2 2 0 0 0 2-2v-2M5 17v2a2 2 0 0 0 2 2" /><span>Instalar en tu móvil</span>
          </button>
        )}
      </nav>
    </Hoja>
  );
}
