import { useEffect, useState } from "react";
import { doc, setDoc } from "firebase/firestore";
import { db } from "../config/firebase.js";
import { Card } from "../components/Card.jsx";
import { useAccion } from "../hooks/useAccion.js";
import { displayName, formatMillions, formatSigned, formatWhen } from "../lib/format.js";
import { memberStyle } from "../lib/members.js";
import { getThemePref, setThemePref } from "../lib/theme.js";
import { vincular } from "../services/acciones.js";
import { watchCollection, watchDoc } from "../services/store.js";
import { useJuego } from "../state/JuegoProvider.jsx";
import { APP_CLAUSULAS } from "../config/constants.js";
import { MIEMBROS } from "../../shared/reglas.js";

export function Liga() {
  const j = useJuego();
  return (
    <>
      {j.me && <Movimientos j={j} />}
      <Vincular j={j} />
      {j.me && <Avisos j={j} />}
      <Reglas j={j} />
      <Card title="Tema">
        <Tema />
      </Card>
      {j.me && <CerrarLiga j={j} />}
      <p className="note">
        Árbitro: {j.arbitro?.ultimaRevision ? `revisado ${formatWhen(j.arbitro.ultimaRevision)}` : "aún sin revisar"} · <a href={APP_CLAUSULAS}>App de cláusulas</a>
      </p>
    </>
  );
}

export function Vincular({ j }) {
  const run = useAccion();
  return (
    <Card title={j.me ? "Cambiar de jugador" : "¿Quién eres?"}>
      <div className="btns">
        {MIEMBROS.map(m => (
          <button key={m} className={`btn ${m === j.me ? "ok" : "ghost"}`} style={memberStyle(m)} disabled={m === j.me}
            onClick={() => run(() => vincular(m, j.uid, j.me), `Hola, ${displayName(m)}`)}>{displayName(m)}</button>
        ))}
      </div>
    </Card>
  );
}

function Movimientos({ j }) {
  const [rows, setRows] = useState([]);
  useEffect(() => watchCollection("juegoMovs", setRows, () => setRows([]), { order: { field: "ts", dir: "desc" }, max: 300 }), []);
  const mios = rows.filter(r => r.member === j.me).slice(0, 40);
  return (
    <Card title={`${displayName(j.me)} · ${formatMillions(j.miEquipo?.saldo || 0)}`}>
      {mios.map(r => (
        <div key={r.id} className="row pl">
          <span><span className="pn" style={{ fontSize: 15 }}>{r.concepto}</span><br /><span className="sub">{formatWhen(r.ts)}</span></span>
          <b className={`mono ${r.cantidad < 0 ? "err" : "up"}`}>{formatSigned(r.cantidad)}</b>
        </div>
      ))}
      {!mios.length && <p className="note">Sin movimientos.</p>}
    </Card>
  );
}

// Los avisos del juego llegan a los móviles que los activaron en la app de cláusulas.
function Avisos({ j }) {
  const [n, setN] = useState(null);
  useEffect(() => watchDoc("avisos/" + j.me, d => setN((d?.tokens || []).length), () => setN(0)), [j.me]);
  return (
    <Card title="Avisos en el móvil">
      {n ? <p className="note">Activados en {n} móvil{n === 1 ? "" : "es"}: fichajes, clausulazos, ofertas, cesiones, votaciones y jornadas.</p>
        : <p className="note">Se activan en la app de cláusulas (Liga → Avisos) y sirven para las dos.</p>}
      {!n && <div className="btns"><a className="btn" href={APP_CLAUSULAS + "?tab=liga"}>Activar en la app de cláusulas</a></div>}
    </Card>
  );
}

function Reglas({ j }) {
  const c = j.config;
  const items = [
    ["Saldo inicial", formatMillions(c.saldoInicial)],
    ["Mercado", `${c.tamMercado} jugadores · 48 h · cierra a las ${c.cierreHora}:00`],
    ["Puja máxima", `saldo + ${c.pujaExtraPct} % de tu plantilla`],
    ["Cláusula", "×1,5 · cada subida +20 % y cuesta el doble"],
    ["Blindaje", `${c.blindajeHoras} h tras fichar`],
    ["Capitán", c.capitan ? "Sí (×2)" : "No"],
    ["Salarios", c.salarios ? `${c.salarioPct} % por jornada` : "No"],
    ["Venta inmediata", c.ventaInmediata ? `${c.ventaPct} % del valor` : "No"],
    ["Plantilla", `máx. ${c.maxPlantilla}`],
    ["Premios", "7 · 6,5 · 6 · 5,5 · 5 M + 1 M por once ideal"],
    ["Saldo", "en positivo 1 h antes del primer partido o 0 puntos"],
    ["Alineación", "bloqueada con la jornada en juego"],
    ["Comodín", "1 cambio por temporada en juego, solo en positivo"],
    ["Clausulazos", "cerrados con la jornada en juego"],
    ["Ofertas", "entre vosotros, caducan a las 72 h"]
  ];
  return (
    <Card title="Reglas">
      {items.map(([k, v]) => <div key={k} className="row pl"><span className="sub">{k}</span><b style={{ textAlign: "right" }}>{v}</b></div>)}
    </Card>
  );
}

// Cierra la liga y vuelve a la portada; al pulsar «Jugar» otra vez se empieza de cero.
function CerrarLiga({ j }) {
  const run = useAccion();
  const [paso, setPaso] = useState(0);
  const cerrar = () => run(() => setDoc(doc(db, "juego/config"), { estado: "espera", cerrada: Date.now(), cerradaPor: j.me }, { merge: true }), "Liga cerrada");
  return (
    <Card title="Cerrar liga" className="zona-peligro">
      <p className="note">Se borra todo (equipos, dinero, fichajes) y vuelve a la portada para crearla de nuevo.</p>
      <div className="btns">
        {paso === 0 && <button className="btn bad" onClick={() => setPaso(1)}>Cerrar liga</button>}
        {paso === 1 && <><button className="btn bad" onClick={cerrar}>Sí, cerrarla</button><button className="btn ghost" onClick={() => setPaso(0)}>Cancelar</button></>}
      </div>
    </Card>
  );
}

function Tema() {
  const [t, setT] = useState(getThemePref());
  const ops = [["light", "Claro"], ["dark", "Oscuro"], ["auto", "Auto"]];
  return <div className="seg seg3">{ops.map(([v, l]) => <button key={v} type="button" className={t === v ? "on" : ""} onClick={() => { setT(v); setThemePref(v); }}>{l}</button>)}</div>;
}
