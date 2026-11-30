// Portada mientras la liga no ha arrancado. «Jugar» la pone en marcha (lo hace el árbitro en su siguiente revisión).
import { useState } from "react";
import { doc, setDoc } from "firebase/firestore";
import { db } from "../config/firebase.js";
import { useAccion } from "../hooks/useAccion.js";
import { displayName } from "../lib/format.js";
import { useJuego } from "../state/JuegoProvider.jsx";
import { Vincular } from "./Liga.jsx";

const PUNTOS = [
  ["💰", "50 M", "para empezar"],
  ["🕔", "17:00", "cierra el mercado"],
  ["🔒", "Cláusulas", "subir cuesta el doble"],
  ["🤝", "Ofertas", "y cesiones entre vosotros"],
  ["🏆", "Premios", "cada jornada"],
  ["🗳️", "Votos", "para cambiar reglas"]
];

export function Landing() {
  const j = useJuego();
  const run = useAccion();
  const [seguro, setSeguro] = useState(false);
  const arrancando = j.configRaw?.estado === "arrancar";
  const cerrada = j.configRaw?.cerrada;
  const jugar = () => run(() => setDoc(doc(db, "juego/config"), { estado: "arrancar", arrancadaPor: j.me, pedido: Date.now() }, { merge: true }), "¡En marcha!");
  return (
    <div className="landing">
      <section className="hero">
        <div className="hero-ball" aria-hidden="true">⚽</div>
        {cerrada && <span className="tag">Liga cerrada {new Date(cerrada).toLocaleDateString("es-ES", { day: "numeric", month: "short" })}{j.configRaw.cerradaPor ? ` por ${displayName(j.configRaw.cerradaPor)}` : ""}</span>}
        <h2>Vuestra liga, vuestras reglas</h2>
        <p>Mercado con pujas, clausulazos y jornadas con los puntos reales de Mister.</p>
      </section>
      <div className="feat">
        {PUNTOS.map(([ic, t, s]) => <div key={t}><span>{ic}</span><b>{t}</b><small>{s}</small></div>)}
      </div>
      {arrancando ? (
        <div className="card empty"><b>Arrancando…</b><br /><span className="sub">En unos minutos se abre el mercado{j.configRaw?.arrancadaPor ? ` · lo ha iniciado ${displayName(j.configRaw.arrancadaPor)}` : ""}.</span></div>
      ) : (
        <>
          <Vincular j={j} />
          <div className="btns center">
            {!seguro
              ? <button className="btn ok play" disabled={!j.me} onClick={() => setSeguro(true)}>{cerrada ? "Volver a crear la liga" : "Jugar"}</button>
              : <button className="btn ok play" onClick={jugar}>¿Empezamos? Sí, arrancar</button>}
          </div>
          {!j.me && <p className="note center">Elige quién eres para poder empezar.</p>}
        </>
      )}
    </div>
  );
}
