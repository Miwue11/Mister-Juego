// Raíz de la app: cabecera, la sección elegida (o la portada), menús de navegación (abajo en móvil,
// lateral en portátil) y los avisos que tapan la pantalla (elegir inicio, tutorial).
import { Suspense, useState } from "react";
import { createPortal } from "react-dom";
import { Empty } from "./components/Card.jsx";
import { Nav } from "./components/Nav.jsx";
import { Rail } from "./components/Rail.jsx";
import { AvisoLectura } from "./components/AvisoLectura.jsx";
import { Cabecera } from "./components/Cabecera.jsx";
import { Esqueleto } from "./components/Esqueleto.jsx";
import { Tutorial, tutorialVisto } from "./components/Tutorial.jsx";
import { UMBRAL, usePullRefresh } from "./hooks/usePullRefresh.js";
import { useJugadorAbierto } from "./hooks/useJugadorAbierto.js";
import { useSeccion } from "./hooks/useSeccion.js";
import { Equipo } from "./sections/equipo/Equipo.jsx";
import { ElegirInicio } from "./sections/equipo/ElegirInicio.jsx";
import { Reelegir, puedeReelegir } from "./sections/equipo/Reelegir.jsx";
import { Sorteando } from "./sections/equipo/Sorteando.jsx";
import { Inicio } from "./sections/inicio/Inicio.jsx";
import { Landing } from "./sections/portada/Landing.jsx";
import { PonerPin } from "./sections/liga/PonerPin.jsx";
import { useJuego } from "./state/JuegoProvider.jsx";
import { identidadDe } from "./lib/navegacion.js";
import { cargarSeccion } from "./lib/cargarSeccion.js";
import { PantallaJugadorCtx } from "./state/pantallaJugador.js";
import { PantallaJugador } from "./sections/jugador/PantallaJugador.jsx";

// Secciones que se descargan al abrirlas por primera vez (Inicio y Equipo van en el arranque).
const Jornada = cargarSeccion(() => import("./sections/jornada/Jornada.jsx"), "Jornada");
const Tabla = cargarSeccion(() => import("./sections/tabla/Tabla.jsx"), "Tabla");
const Jugadores = cargarSeccion(() => import("./sections/jugadores/Jugadores.jsx"), "Jugadores");
const Liga = cargarSeccion(() => import("./sections/liga/Liga.jsx"), "Liga");
const Mercado = cargarSeccion(() => import("./sections/mercado/Mercado.jsx"), "Mercado");
const MisLigas = cargarSeccion(() => import("./sections/ligas/MisLigas.jsx"), "MisLigas");
const Muro = cargarSeccion(() => import("./sections/muro/Muro.jsx"), "Muro");
const Votos = cargarSeccion(() => import("./sections/votos/Votos.jsx"), "Votos");
const SECTIONS = { inicio: Inicio, mercado: Mercado, equipo: Equipo, jugadores: Jugadores, jornada: Jornada, tabla: Tabla, muro: Muro, votos: Votos, liga: Liga, ligas: MisLigas };

// La app: elige qué se ve según haya liga, esté en marcha o no, y la pestaña activa.
export function App() {
  const j = useJuego();
  const [inicial] = useState(tabInicial);
  const { tab, params, goTo } = useSeccion(inicial);
  const tirando = usePullRefresh();
  const { jugador, accion, abrir, cerrar, soltar } = useJugadorAbierto();
  // Cambiar de sección desde el menú cierra la pantalla del jugador si estaba abierta (la sección ocupa su entrada).
  const irA = (t, p) => { if (jugador) soltar(); goTo(t, p); };
  const [tuto, setTuto] = useState(() => !tutorialVisto());
  const Section = SECTIONS[tab];
  const activa = j.configRaw?.estado === "activa" && !!j.me && !j.saliendo;
  const pendientes = { equipo: (j.ofertasRecibidas || 0) > 0 };
  const listo = activa && j.ready;
  return (
    <div className={`wrap ${activa ? "con-nav" : ""}`} data-seccion={activa ? identidadDe(tab) : "portada"} key={j.codigo || "sin-liga"}>
      {tirando > 0 && <div className="pull" style={{ height: tirando }}>{tirando >= UMBRAL * 0.6 ? "Suelta para recargar" : "Tira para recargar"}</div>}
      <Cabecera j={j} activa={activa} tab={tab} goTo={activa ? irA : null} />
      <AvisoLectura />
      <main className={activa ? `sec-${tab}` : "sec-portada"}>
        {j.ready && j.me && j.liga?.miembros?.[j.me] && !j.liga.miembros[j.me].pin && <PonerPin j={j} />}
        {j.authError ? <Empty>No se pudo conectar: {j.authError}</Empty> : !j.ready ? <Esqueleto /> : activa ? <PantallaJugadorCtx.Provider value={abrir}><Suspense fallback={<Esqueleto />}><Section goTo={goTo} params={params} /></Suspense></PantallaJugadorCtx.Provider> : <Landing />}
      </main>
      {listo && jugador && createPortal(<PantallaJugadorCtx.Provider value={abrir}><PantallaJugador key={jugador} j={j} id={jugador} accion={accion} onClose={cerrar} /></PantallaJugadorCtx.Provider>, document.body)}
      {listo && <Bloqueos j={j} tuto={tuto} finTuto={() => setTuto(false)} />}
      {listo && <Nav tab={tab} setTab={irA} avisos={pendientes} />}
      {listo && <Rail tab={tab} setTab={irA} avisos={pendientes} nombre={j.liga?.nombre} />}
    </div>
  );
}

// Pestaña al abrir: la de la dirección (?tab=…) si existe, si no «Inicio».
function tabInicial() {
  const t = new URLSearchParams(window.location.search).get("tab");
  return SECTIONS[t] ? t : "inicio";
}

// Pantallas que tapan la app hasta que se resuelven: elegir cómo empiezas, el sorteo, volver a elegir y el tutorial.
function Bloqueos({ j, tuto, finTuto }) {
  return (
    <>
      {j.liga?.miembros?.[j.me] && !j.miEquipo?.inicio && <ElegirInicio j={j} />}
      {j.miEquipo?.pideAleatorio && <Sorteando />}
      {puedeReelegir(j) && <Reelegir j={j} />}
      {j.miEquipo && !j.miEquipo.pideAleatorio && tuto && <Tutorial onFin={finTuto} />}
    </>
  );
}
