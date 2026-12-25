// Sala de espera de una liga sin arrancar: código, invitar, quién está, opciones y el botón de jugar.
import { useState } from "react";
import { useAccion } from "../../hooks/useAccion.js";
import { displayName } from "../../lib/format.js";
import { memberStyle } from "../../lib/members.js";
import { arrancarLiga, salirLiga } from "../../services/ligas.js";
import { Invitar } from "../../components/Invitar.jsx";
import { BorrarLiga } from "../../components/BorrarLiga.jsx";
import { useToast } from "../../state/ToastProvider.jsx";
import { PrimerosPasos } from "../../components/liga/PrimerosPasos.jsx";
import { OpcionesLiga } from "../../components/liga/Opciones.jsx";
import { BotonInstalar } from "../../components/BotonInstalar.jsx";
import { Hero } from "./Hero.jsx";

// Sala de espera: el código para invitar, quién se ha unido y el botón de arrancar (solo el creador).
export function Sala({ j }) {
  const run = useAccion();
  const toast = useToast();
  const [seguro, setSeguro] = useState(false);
  const estado = j.configRaw?.estado;
  const copiar = async () => { try { await navigator.clipboard.writeText(j.codigo); toast("Código copiado"); } catch { toast(j.codigo); } };
  const miembros = j.miembros;
  return (
    <div className="landing">
      <Hero titulo={j.liga.nombre} texto={j.configRaw?.cerrada ? "Liga cerrada. Podéis volver a empezar cuando queráis." : "Comparte el código y, cuando estéis todos, a jugar."} />
      <div className="codigo-card">
        <span className="k">Código de la liga</span>
        <button className="codigo" onClick={copiar} aria-label={`Copiar código ${j.codigo}`}>{j.codigo.split("").map((c, i) => <span key={i}>{c}</span>)}</button>
        <span className="k">Invitar</span>
        <Invitar j={j} className="btns invitar" />
      </div>
      <div className="card">
        <div className="row"><h2>Jugadores</h2><span className="sub">{miembros.length}</span></div>
        <div className="miembros">
          {miembros.map(m => <span key={m} className="miembro" style={memberStyle(m)}><i />{displayName(m)}{j.liga.miembros[m]?.admin && <small> (crea)</small>}{m === j.me && <small> (tú)</small>}</span>)}
        </div>
      </div>
      {j.esAdmin && estado !== "arrancar" && <OpcionesLiga j={j} />}
      {estado === "arrancar" ? (
        <div className="card empty"><b>Arrancando…</b><br /><span className="sub">En un par de minutos se abre el mercado.</span></div>
      ) : j.esAdmin ? (
        <div className="btns center">
          {!seguro
            ? <button className="btn ok play" onClick={() => setSeguro(true)}>{j.configRaw?.cerrada ? "Volver a empezar" : "Jugar"}</button>
            : <button className="btn confirma play" onClick={() => run(() => arrancarLiga(j.codigo, j.me), "¡En marcha!")}>¿Empezamos con {miembros.length}? Sí</button>}
        </div>
      ) : (
        <p className="note center">Esperando a que {Object.keys(j.liga.miembros).find(m => j.liga.miembros[m].admin) || "el creador"} arranque la liga.</p>
      )}
      <PrimerosPasos j={j} />
      {j.esAdmin && estado !== "arrancar" && <BorrarLiga j={j} />}
      <div className="btns center">
        <button className="btn ghost sm" onClick={() => j.irAPortada(null)}>Mis ligas</button>
        <BotonInstalar className="btn ghost sm" />
        <button className="btn ghost sm" onClick={() => run(() => salirLiga(j.uid, j.codigo, j.me), "Has salido de la liga", () => j.cambiarLiga(null))}>Salir de esta liga</button>
      </div>
    </div>
  );
}
