import { useEffect, useRef, useState } from "react";
import { Empty } from "./components/Card.jsx";
import { MenuLiga, Nav } from "./components/Nav.jsx";
import { Esqueleto } from "./components/Esqueleto.jsx";
import { BotonAyuda, Tutorial, tutorialVisto } from "./components/Ayuda.jsx";
import { displayName, formatMillions } from "./lib/format.js";
import { memberStyle } from "./lib/members.js";
import { ElegirInicio, Equipo, Reelegir, puedeReelegir } from "./sections/Equipo.jsx";
import { Jornada } from "./sections/Jornada.jsx";
import { Jugadores } from "./sections/Jugadores.jsx";
import { Landing } from "./sections/Landing.jsx";
import { Liga } from "./sections/Liga.jsx";
import { PonerPin } from "./sections/liga/Pin.jsx";
import { Mercado } from "./sections/Mercado.jsx";
import { MisLigas } from "./sections/MisLigas.jsx";
import { Muro } from "./sections/Muro.jsx";
import { Votos } from "./sections/Votos.jsx";
import { useJuego } from "./state/JuegoProvider.jsx";

const SECTIONS = { mercado: Mercado, equipo: Equipo, jugadores: Jugadores, jornada: Jornada, muro: Muro, votos: Votos, liga: Liga, ligas: MisLigas };

// Tirar hacia abajo desde arriba del todo recarga la app.
function usePullRefresh() {
  const [tirando, setTirando] = useState(0);
  const y0 = useRef(null);
  useEffect(() => {
    const start = e => { y0.current = window.scrollY <= 0 && !document.querySelector(".hoja-bg") ? e.touches[0].clientY : null; };
    const move = e => { if (y0.current != null) setTirando(Math.max(0, Math.min(90, e.touches[0].clientY - y0.current))); };
    const end = () => { if (y0.current != null && tirando >= 70) window.location.reload(); y0.current = null; setTirando(0); };
    window.addEventListener("touchstart", start, { passive: true });
    window.addEventListener("touchmove", move, { passive: true });
    window.addEventListener("touchend", end);
    return () => { window.removeEventListener("touchstart", start); window.removeEventListener("touchmove", move); window.removeEventListener("touchend", end); };
  }, [tirando]);
  return tirando;
}

export function App() {
  const j = useJuego();
  const [tab, setTabRaw] = useState(() => {
    const t = new URLSearchParams(window.location.search).get("tab");
    return SECTIONS[t] ? t : "mercado";
  });
  const [params, setParams] = useState({});
  const goTo = (t, p = {}) => { setParams(p); setTabRaw(t); window.scrollTo(0, 0); };
  const tirando = usePullRefresh();
  const Section = SECTIONS[tab];
  const activa = j.configRaw?.estado === "activa" && !!j.me;
  const pendientes = { equipo: (j.ofertasRecibidas || 0) > 0 };
  const [tuto, setTuto] = useState(() => !tutorialVisto());
  return (
    <div className={`wrap ${activa ? "con-nav" : ""}`} key={j.codigo || "sin-liga"}>
      {tirando > 0 && <div className="pull" style={{ height: tirando }}>{tirando >= 70 ? "Suelta para recargar" : "Tira para recargar"}</div>}
      <header className="app-header">
        {activa && j.ready && <MenuLiga tab={tab} setTab={t => goTo(t)} avisos={pendientes} nombre={j.liga?.nombre} />}
        <img className="logo-cab" src="liguilla-v2-192.png" alt="" width="30" height="30" />
        <h1>{activa && j.liga?.nombre ? j.liga.nombre : "La Liguilla"}</h1>
        {activa && <BotonAyuda tab={tab} />}
        {j.me && <span className="chip" style={memberStyle(j.me)}>{displayName(j.me)}{j.miEquipo && <> · <b>{formatMillions(j.miEquipo.saldo)}</b></>}</span>}
      </header>
      <main>
        {j.ready && j.me && j.liga?.miembros?.[j.me] && !j.liga.miembros[j.me].pin && <PonerPin j={j} />}
        {j.authError ? <Empty>No se pudo conectar: {j.authError}</Empty> : !j.ready ? <Esqueleto /> : activa ? <Section goTo={goTo} params={params} /> : <Landing />}
      </main>
      {activa && j.ready && j.liga?.miembros?.[j.me] && !j.miEquipo?.inicio && <ElegirInicio j={j} />}
      {activa && j.ready && puedeReelegir(j) && <Reelegir j={j} />}
      {activa && j.ready && j.miEquipo && tuto && <Tutorial onFin={() => setTuto(false)} />}
      {activa && j.ready && <Nav tab={tab} setTab={t => goTo(t)} avisos={pendientes} />}
    </div>
  );
}
