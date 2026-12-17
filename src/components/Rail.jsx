// Barra lateral de navegación en pantallas anchas (portátil).
import { I, IM, MAS, PRINCIPALES, seccionDe } from "../lib/navegacion.js";
import { Escudo } from "./Escudo.jsx";
import { IconoNav } from "./IconoNav.jsx";

// Menú lateral para portátil y escritorio (≥1024 px): todas las secciones a la vista, sin barra
// de abajo ni menú «Más». En móvil está oculto por CSS (styles/responsive.css).
export function Rail({ tab, setTab, avisos = {}, nombre }) {
  tab = seccionDe(tab);
  const boton = ([id, l], icono) => (
    <button key={id} className={tab === id ? "on" : ""} aria-current={tab === id ? "page" : undefined} onClick={() => setTab(id)}>
      <IconoNav d={icono} /><span>{l}</span>{avisos[id] ? <span className="punto" aria-label="novedades" /> : null}
    </button>
  );
  return (
    <nav className="rail" aria-label="Secciones">
      <div className="rail-cab">
        <Escudo t={34} titulo="" />
        <div><b>{nombre || "La Liguilla"}</b><small>La Liguilla</small></div>
      </div>
      {PRINCIPALES.map(p => boton(p, I[p[0]]))}
      <hr />
      {MAS.map(p => boton(p, IM[p[0]]))}
    </nav>
  );
}
