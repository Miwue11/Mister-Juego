import { useState } from "react";
import { Empty } from "./components/Card.jsx";
import { TABS } from "./config/constants.js";
import { displayName, formatMillions } from "./lib/format.js";
import { memberStyle } from "./lib/members.js";
import { Equipo } from "./sections/Equipo.jsx";
import { Jornada } from "./sections/Jornada.jsx";
import { Jugadores } from "./sections/Jugadores.jsx";
import { Landing } from "./sections/Landing.jsx";
import { Liga } from "./sections/Liga.jsx";
import { Mercado } from "./sections/Mercado.jsx";
import { Muro } from "./sections/Muro.jsx";
import { Votos } from "./sections/Votos.jsx";
import { useJuego } from "./state/JuegoProvider.jsx";

const SECTIONS = { mercado: Mercado, equipo: Equipo, jugadores: Jugadores, jornada: Jornada, muro: Muro, votos: Votos, liga: Liga };

export function App() {
  const j = useJuego();
  const [tab, setTab] = useState(() => {
    const t = new URLSearchParams(window.location.search).get("tab");
    return SECTIONS[t] ? t : "mercado";
  });
  const Section = SECTIONS[tab];
  const activa = j.configRaw?.estado === "activa";
  return (
    <div className="wrap">
      <header className="app-header">
        <h1>Mister Juego</h1>
        {j.me && <span className="chip" style={memberStyle(j.me)}>{displayName(j.me)}{j.miEquipo && <> · <b>{formatMillions(j.miEquipo.saldo)}</b></>}</span>}
      </header>
      {activa && <nav className="tabs">
        {TABS.map(t => <button key={t.id} className={tab === t.id ? "on" : ""} onClick={() => setTab(t.id)}>{t.label}</button>)}
      </nav>}
      <main>
        {j.authError ? <Empty>No se pudo conectar: {j.authError}</Empty> : !j.ready ? <Empty>Cargando…</Empty> : activa ? <Section goTo={setTab} /> : <Landing />}
      </main>
    </div>
  );
}
