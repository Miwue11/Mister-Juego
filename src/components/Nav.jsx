// Barra de pestañas abajo (zona del pulgar). Tablón, Votos y Liga van en el menú hamburguesa de arriba.
import { useEffect, useState } from "react";
import { Instalar, yaInstalada } from "./Instalar.jsx";

const I = {
  inicio: "M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1v-9Z",
  mercado: "M3 7h18l-2 12H5L3 7Zm4 0a5 5 0 0 1 10 0",
  equipo: "M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6l7-3Z",
  tabla: "M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4ZM7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3",
  jugadores: "M10 10a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 11a7 7 0 0 1 14 0M21 21l-3-3m1-4a3 3 0 1 1-6 0 3 3 0 0 1 6 0",
  mas: "M5 12h.01M12 12h.01M19 12h.01"
};
// La sección Jornada se abre desde Clasificación: en las barras se marca Clasificación.
const seccionDe = tab => (tab === "jornada" ? "tabla" : tab);
const Icono = ({ d }) => <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;

export const PRINCIPALES = [["inicio", "Inicio"], ["mercado", "Mercado"], ["equipo", "Equipo"], ["tabla", "Clasificación"], ["jugadores", "Jugadores"]];
export const MAS = [["ligas", "Mis ligas"], ["muro", "Tablón"], ["votos", "Votos"], ["liga", "Liga"]];
// Título de cada sección en la barra superior.
const TITULOS = { ...Object.fromEntries([...PRINCIPALES, ...MAS]), equipo: "Mi equipo", jornada: "Jornada" };
export const tituloDe = tab => TITULOS[tab] || "La Liguilla";

const IM = {
  ligas: "M8 7h12M8 12h12M8 17h12M4 7h.01M4 12h.01M4 17h.01",
  muro: "M4 5h16v11H8l-4 4V5Zm4 4h8m-8 3h5",
  votos: "M9 11l3 3 8-8M20 12v7a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h11",
  liga: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm7.4-3a7.4 7.4 0 0 0-.1-1.2l2-1.6-2-3.4-2.4 1a7 7 0 0 0-2-1.2L14.5 3h-5l-.4 2.6a7 7 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.6a7.4 7.4 0 0 0 0 2.4l-2 1.6 2 3.4 2.4-1a7 7 0 0 0 2 1.2l.4 2.6h5l.4-2.6a7 7 0 0 0 2-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2Z"
};

// Menú hamburguesa (arriba a la izquierda): Mis ligas, Tablón, Votos y Liga.
export function MenuLiga({ tab, setTab, avisos = {}, nombre }) {
  const [abierto, setAbierto] = useState(false);
  const [instalar, setInstalar] = useState(false);
  useEffect(() => {
    if (!abierto) return;
    const k = e => e.key === "Escape" && setAbierto(false);
    window.addEventListener("keydown", k);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", k); document.body.style.overflow = prev; };
  }, [abierto]);
  const ir = id => { setTab(id); setAbierto(false); };
  return (
    <>
      <button className="hamburguesa" aria-label="Menú de la liga" aria-expanded={abierto} onClick={() => setAbierto(true)}>
        <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
        {MAS.some(([id]) => avisos[id]) ? <span className="punto" /> : null}
      </button>
      {abierto && (
        <div className="cajon-bg" onClick={() => setAbierto(false)}>
          <nav className="cajon" aria-label="Menú de la liga" onClick={e => e.stopPropagation()}>
            <div className="cajon-cab">
              <img src="liguilla-v2-192.png" alt="" width="40" height="40" />
              <div><b>{nombre || "La Liguilla"}</b><small>La Liguilla</small></div>
            </div>
            {MAS.map(([id, l]) => (
              <button key={id} className={tab === id ? "on" : ""} aria-current={tab === id ? "page" : undefined} onClick={() => ir(id)}>
                <Icono d={IM[id]} /><span>{l}</span>{avisos[id] ? <span className="punto" aria-label="novedades" /> : null}
              </button>
            ))}
            {!yaInstalada() && (
              <button className="cajon-instalar" onClick={() => { setAbierto(false); setInstalar(true); }}>
                <Icono d="M12 3v12m0 0-4-4m4 4 4-4M7 21h10a2 2 0 0 0 2-2v-2M5 17v2a2 2 0 0 0 2 2" /><span>Instalar en tu móvil</span>
              </button>
            )}
            <button className="cajon-cerrar" onClick={() => setAbierto(false)}>Cerrar</button>
          </nav>
        </div>
      )}
      {instalar && <Instalar onClose={() => setInstalar(false)} />}
    </>
  );
}

// Barra de abajo en el móvil con las cinco secciones principales.
export function Nav({ tab, setTab, avisos = {} }) {
  tab = seccionDe(tab);
  return (
    <nav className="bnav" aria-label="Secciones">
      {PRINCIPALES.map(([id, l]) => (
        <button key={id} className={tab === id ? "on" : ""} aria-current={tab === id ? "page" : undefined} onClick={() => setTab(id)}>
          <Icono d={I[id]} /><span>{l}</span>{avisos[id] ? <span className="punto" /> : null}
        </button>
      ))}
    </nav>
  );
}

// Menú lateral para portátil y escritorio (≥1024 px): todas las secciones a la vista, sin hamburguesa
// ni barra de abajo. En móvil está oculto por CSS (styles/responsive.css).
export function Rail({ tab, setTab, avisos = {}, nombre }) {
  tab = seccionDe(tab);
  const boton = ([id, l], icono) => (
    <button key={id} className={tab === id ? "on" : ""} aria-current={tab === id ? "page" : undefined} onClick={() => setTab(id)}>
      <Icono d={icono} /><span>{l}</span>{avisos[id] ? <span className="punto" aria-label="novedades" /> : null}
    </button>
  );
  return (
    <nav className="rail" aria-label="Secciones">
      <div className="rail-cab">
        <img src="liguilla-v2-192.png" alt="" width="36" height="36" />
        <div><b>{nombre || "La Liguilla"}</b><small>La Liguilla</small></div>
      </div>
      {PRINCIPALES.map(p => boton(p, I[p[0]]))}
      <hr />
      {MAS.map(p => boton(p, IM[p[0]]))}
    </nav>
  );
}
