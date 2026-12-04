// Menú lateral (cajón) de la liga: todas las secciones, tu liga y cambiar de liga.
import { useEffect, useState } from "react";
import { Instalar, yaInstalada } from "./Instalar.jsx";
import { IM, Icono, MAS } from "./Nav.jsx";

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
