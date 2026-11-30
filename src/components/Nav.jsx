// Barra de pestañas abajo (zona del pulgar). Lo menos usado va en «Más».
import { useState } from "react";

const I = {
  mercado: "M3 7h18l-2 12H5L3 7Zm4 0a5 5 0 0 1 10 0",
  equipo: "M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6l7-3Z",
  jornada: "M4 5h16v14H4zM4 10h16M9 5v14",
  jugadores: "M10 10a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 11a7 7 0 0 1 14 0M21 21l-3-3m1-4a3 3 0 1 1-6 0 3 3 0 0 1 6 0",
  mas: "M5 12h.01M12 12h.01M19 12h.01"
};
const Icono = ({ d }) => <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;

export const PRINCIPALES = [["mercado", "Mercado"], ["equipo", "Equipo"], ["jornada", "Jornada"], ["jugadores", "Jugadores"]];
export const MAS = [["muro", "Tablón"], ["votos", "Votos"], ["liga", "Liga"]];

export function Nav({ tab, setTab, avisos = {} }) {
  const [mas, setMas] = useState(false);
  const enMas = MAS.some(([id]) => id === tab);
  return (
    <>
      {mas && (
        <div className="mas-bg" onClick={() => setMas(false)}>
          <div className="mas" role="menu" onClick={e => e.stopPropagation()}>
            {MAS.map(([id, l]) => (
              <button key={id} role="menuitem" className={tab === id ? "on" : ""} onClick={() => { setTab(id); setMas(false); }}>
                {l}{avisos[id] ? <span className="punto" aria-label="novedades" /> : null}
              </button>
            ))}
          </div>
        </div>
      )}
      <nav className="bnav" aria-label="Secciones">
        {PRINCIPALES.map(([id, l]) => (
          <button key={id} className={tab === id ? "on" : ""} aria-current={tab === id ? "page" : undefined} onClick={() => { setTab(id); setMas(false); }}>
            <Icono d={I[id]} /><span>{l}</span>{avisos[id] ? <span className="punto" /> : null}
          </button>
        ))}
        <button className={enMas || mas ? "on" : ""} aria-expanded={mas} onClick={() => setMas(m => !m)}>
          <Icono d={I.mas} /><span>Más</span>{MAS.some(([id]) => avisos[id]) ? <span className="punto" /> : null}
        </button>
      </nav>
    </>
  );
}
