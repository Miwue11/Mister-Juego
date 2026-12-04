// Raíz de la app: cabecera, la sección elegida (o la portada), menús de navegación (abajo en móvil,
// lateral en portátil) y los avisos que tapan la pantalla (elegir inicio, tutorial).
import { useEffect, useRef, useState } from "react";
import { Empty } from "./components/Card.jsx";
import { MenuLiga, Nav, Rail, tituloDe } from "./components/Nav.jsx";
import { Esqueleto } from "./components/Esqueleto.jsx";
import { BotonAyuda, Tutorial, tutorialVisto } from "./components/Ayuda.jsx";
import { formatMillions } from "./lib/format.js";
import { Equipo } from "./sections/equipo/Equipo.jsx";
import { ElegirInicio, Reelegir, Sorteando, puedeReelegir } from "./sections/equipo/ElegirInicio.jsx";
import { Jornada } from "./sections/jornada/Jornada.jsx";
import { Tabla } from "./sections/tabla/Tabla.jsx";
import { Inicio } from "./sections/inicio/Inicio.jsx";
import { Jugadores } from "./sections/jugadores/Jugadores.jsx";
import { Landing } from "./sections/portada/Landing.jsx";
import { Liga } from "./sections/liga/Liga.jsx";
import { PonerPin } from "./sections/liga/Pin.jsx";
import { Mercado } from "./sections/mercado/Mercado.jsx";
import { MisLigas } from "./sections/ligas/MisLigas.jsx";
import { Muro } from "./sections/muro/Muro.jsx";
import { Votos } from "./sections/votos/Votos.jsx";
import { useJuego } from "./state/JuegoProvider.jsx";
import { PantallaJugadorCtx } from "./state/pantallaJugador.js";
import { PantallaJugador } from "./sections/jugador/PantallaJugador.jsx";

const SECTIONS = { inicio: Inicio, mercado: Mercado, equipo: Equipo, jugadores: Jugadores, jornada: Jornada, tabla: Tabla, muro: Muro, votos: Votos, liga: Liga, ligas: MisLigas };

// Tirar hacia abajo desde arriba del todo recarga la app. Solo con un gesto claramente vertical
// y largo: no cuenta si empieza dentro de algo que se desliza en horizontal (tira de jornadas,
// chips, gráficas…) ni si el dedo se mueve más de lado que hacia abajo.
const UMBRAL = 110;
// ¿El dedo empieza dentro de algo que se desliza en horizontal (tira, chips, gráficas)?
function dentroDeScrollHorizontal(el) {
  for (let n = el; n && n !== document.body; n = n.parentElement) {
    if (n.scrollWidth > n.clientWidth + 2) {
      const ox = getComputedStyle(n).overflowX;
      if (ox === "auto" || ox === "scroll") return true;
    }
  }
  return false;
}
// Capas por encima de la página (pantalla del jugador, hojas, menú, tutorial…): con alguna abierta no se recarga.
const CAPAS = ".pj, .hoja-bg, .cajon-bg, .tuto-bg, .inicio-bg";
// Tirar hacia abajo desde arriba del todo para recargar: devuelve cuánto se ha tirado (para la franja).
function usePullRefresh() {
  const [tirando, setTirando] = useState(0);
  const g = useRef(null);
  useEffect(() => {
    const start = e => {
      const t = e.touches[0];
      g.current = e.touches.length === 1 && window.scrollY <= 0 && !document.querySelector(CAPAS) && !dentroDeScrollHorizontal(e.target)
        ? { x: t.clientX, y: t.clientY, dir: null } : null;
    };
    const move = e => {
      const s = g.current; if (!s) return;
      const t = e.touches[0], dx = t.clientX - s.x, dy = t.clientY - s.y;
      // Decide la dirección con los primeros 12 px: si es de lado (o hacia arriba), se descarta.
      if (!s.dir) { if (Math.hypot(dx, dy) < 12) return; s.dir = dy > Math.abs(dx) * 1.5 ? "v" : "x"; }
      if (s.dir !== "v" || window.scrollY > 0) { g.current = null; setTirando(0); return; }
      setTirando(Math.max(0, Math.min(140, dy * 0.6)));
    };
    const end = () => { if (g.current?.dir === "v" && tirando >= UMBRAL * 0.6) window.location.reload(); g.current = null; setTirando(0); };
    window.addEventListener("touchstart", start, { passive: true });
    window.addEventListener("touchmove", move, { passive: true });
    window.addEventListener("touchend", end);
    window.addEventListener("touchcancel", end);
    return () => { window.removeEventListener("touchstart", start); window.removeEventListener("touchmove", move); window.removeEventListener("touchend", end); window.removeEventListener("touchcancel", end); };
  }, [tirando]);
  return tirando;
}

// La app: elige qué se ve según haya liga, esté en marcha o no, y la pestaña activa.
export function App() {
  const j = useJuego();
  const [tab, setTabRaw] = useState(() => {
    const t = new URLSearchParams(window.location.search).get("tab");
    return SECTIONS[t] ? t : "inicio";
  });
  const [params, setParams] = useState({});
  const goTo = (t, p = {}) => { setParams(p); setTabRaw(t); window.scrollTo(0, 0); };
  const tirando = usePullRefresh();
  const Section = SECTIONS[tab];
  const activa = j.configRaw?.estado === "activa" && !!j.me;
  const pendientes = { equipo: (j.ofertasRecibidas || 0) > 0 };
  const [tuto, setTuto] = useState(() => !tutorialVisto());
  // Pantalla de un jugador abierta (id) y, si se pide, con una acción ya abierta (p. ej. "pujar").
  // Se apila en el historial para que «atrás» del móvil la cierre.
  const [jugador, setJugador] = useState(null);
  const [accionJugador, setAccionJugador] = useState(null);
  const abrirJugador = (id, accion = null) => { if (id == null) return; window.history.pushState({ jugador: String(id) }, ""); setAccionJugador(accion); setJugador(String(id)); };
  const cerrarJugador = () => (window.history.state?.jugador ? window.history.back() : setJugador(null));
  useEffect(() => {
    const f = e => setJugador(e.state?.jugador || null);
    window.addEventListener("popstate", f);
    return () => window.removeEventListener("popstate", f);
  }, []);
  // La barra superior se encoge en cuanto bajas un poco.
  const [plegada, setPlegada] = useState(false);
  useEffect(() => {
    const f = () => setPlegada(window.scrollY > 12);
    window.addEventListener("scroll", f, { passive: true });
    return () => window.removeEventListener("scroll", f);
  }, []);
  return (
    <div className={`wrap ${activa ? "con-nav" : ""}`} key={j.codigo || "sin-liga"}>
      {tirando > 0 && <div className="pull" style={{ height: tirando }}>{tirando >= UMBRAL * 0.6 ? "Suelta para recargar" : "Tira para recargar"}</div>}
      {/* Barra superior fija: menú, título de la sección con la liga debajo, ayuda y tu saldo. */}
      <header className={`app-header ${plegada ? "plegada" : ""}`}>
        {activa && j.ready && <MenuLiga tab={tab} setTab={t => goTo(t)} avisos={pendientes} nombre={j.liga?.nombre} />}
        {!activa && <img className="logo-cab" src="liguilla-v2-192.png" alt="" width="30" height="30" />}
        <div className="ab-tit">
          <h1>{activa ? tituloDe(tab) : "La Liguilla"}</h1>
          {activa && j.liga?.nombre && <small>{j.liga.nombre}</small>}
        </div>
        {activa && <BotonAyuda tab={tab} />}
        {j.miEquipo && <span className="saldo" aria-label="Tu saldo"><i aria-hidden="true" />{formatMillions(j.miEquipo.saldo)}</span>}
      </header>
      <main className={activa ? `sec-${tab}` : "sec-portada"}>
        {j.ready && j.me && j.liga?.miembros?.[j.me] && !j.liga.miembros[j.me].pin && <PonerPin j={j} />}
        {j.authError ? <Empty>No se pudo conectar: {j.authError}</Empty> : !j.ready ? <Esqueleto /> : activa ? <PantallaJugadorCtx.Provider value={abrirJugador}><Section goTo={goTo} params={params} /></PantallaJugadorCtx.Provider> : <Landing />}
      </main>
      {activa && j.ready && jugador && <PantallaJugador key={jugador} j={j} id={jugador} accion={accionJugador} onClose={cerrarJugador} goTo={goTo} />}
      {activa && j.ready && j.liga?.miembros?.[j.me] && !j.miEquipo?.inicio && <ElegirInicio j={j} />}
      {activa && j.ready && j.miEquipo?.pideAleatorio && <Sorteando />}
      {activa && j.ready && puedeReelegir(j) && <Reelegir j={j} />}
      {activa && j.ready && j.miEquipo && !j.miEquipo.pideAleatorio && tuto && <Tutorial onFin={() => setTuto(false)} />}
      {activa && j.ready && <Nav tab={tab} setTab={t => goTo(t)} avisos={pendientes} />}
      {activa && j.ready && <Rail tab={tab} setTab={t => goTo(t)} avisos={pendientes} nombre={j.liga?.nombre} />}
    </div>
  );
}
