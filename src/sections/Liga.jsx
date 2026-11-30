import { useEffect, useState } from "react";
import { setDoc } from "firebase/firestore";
import { collection, doc } from "../lib/liga.js";
import { db } from "../config/firebase.js";
import { Card } from "../components/Card.jsx";
import { useAccion } from "../hooks/useAccion.js";
import { displayName, formatMillions, formatSigned, formatWhen } from "../lib/format.js";
import { memberStyle } from "../lib/members.js";
import { getThemePref, setThemePref } from "../lib/theme.js";
import { watchCollection, watchDoc } from "../services/store.js";
import { useJuego } from "../state/JuegoProvider.jsx";
import { useToast } from "../state/ToastProvider.jsx";
import { cerrarLiga, enlaceInvitacion, salirLiga } from "../services/ligas.js";
import { disablePush, enablePush, probarAviso, pushStatus } from "../services/push.js";
import { APP_CLAUSULAS } from "../config/constants.js";
import { CONFIG_INICIAL, FUENTES, OPCIONES, PRESETS_PUNTUACION, pesosDe, textoPuntuacion } from "../../shared/reglas.js";

export function Liga() {
  const j = useJuego();
  return (
    <>
      <TuLiga j={j} />
      <Movimientos j={j} />
      <Avisos j={j} />
      {j.esAdmin && <OpcionesLiga j={j} />}
      <Reglas j={j} />
      <Card title="Tema">
        <Tema />
      </Card>
      {j.esAdmin && <CerrarLiga j={j} />}
      <p className="note">
        Árbitro: {j.arbitro?.ultimaRevision ? `revisado ${formatWhen(j.arbitro.ultimaRevision)}` : "aún sin revisar"}
      </p>
    </>
  );
}

// Tu liga: nombre, código para invitar, jugadores y cambiar o salir.
function TuLiga({ j }) {
  const run = useAccion();
  const toast = useToast();
  const compartir = async () => {
    const enlace = enlaceInvitacion(j.codigo);
    const texto = `Únete a mi liga «${j.liga.nombre}» en Cantal League. Código: ${j.codigo}`;
    try {
      if (navigator.share) await navigator.share({ title: "Cantal League", text: texto, url: enlace });
      else { await navigator.clipboard.writeText(`${texto}\n${enlace}`); toast("Invitación copiada"); }
    } catch { /* cancelado */ }
  };
  return (
    <Card title={j.liga.nombre}>
      <div className="row"><span className="sub">Código</span><b className="codigo-mini">{j.codigo}</b></div>
      <div className="miembros">{j.miembros.map(m => <span key={m} className="miembro" style={memberStyle(m)}><i />{displayName(m)}{m === j.me && <small> · tú</small>}</span>)}</div>
      <div className="btns">
        <button className="btn ok" onClick={compartir}>Invitar</button>
        <button className="btn ghost" onClick={() => j.cambiarLiga(null)}>Cambiar de liga</button>
        <button className="btn ghost" onClick={() => run(() => salirLiga(j.uid, j.codigo, j.me), "Has salido de la liga", () => j.cambiarLiga(null))}>Salir</button>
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

// Avisos al móvil de Cantal League: se activan aquí, en cada móvil, y valen para todas tus ligas.
const TXT_AVISOS = {
  "ios-install": "En iPhone, primero instálala: Compartir → «Añadir a pantalla de inicio», y ábrela desde el icono.",
  unsupported: "Este navegador no admite avisos.",
  denied: "Están bloqueados en los ajustes del navegador para esta web."
};
export function Avisos({ j }) {
  const run = useAccion();
  const [estado, setEstado] = useState(null);
  const refrescar = () => pushStatus().then(setEstado);
  useEffect(() => { refrescar(); }, []);
  return (
    <Card title="Avisos en el móvil">
      {TXT_AVISOS[estado] && <p className="note">{TXT_AVISOS[estado]}</p>}
      {estado === "granted" ? (
        <>
          <p className="note ok">Activados en este móvil: fichajes, pujas perdidas, clausulazos, ofertas, cesiones, votaciones, saldo negativo y jornadas.</p>
          <div className="btns">
            <button className="btn ghost" onClick={() => run(probarAviso, "Aviso de prueba enviado")}>Probar</button>
            <button className="btn ghost" onClick={() => run(() => disablePush(j.uid).then(refrescar), "Avisos quitados en este móvil")}>Quitar en este móvil</button>
          </div>
        </>
      ) : estado === "default" && (
        <div className="btns"><button className="btn ok" onClick={() => run(() => enablePush(j.uid).then(refrescar), "Avisos activados")}>Activar avisos</button></div>
      )}
    </Card>
  );
}

// Opciones de la liga (solo admin). En la sala de espera se guardan para el arranque;
// con la liga en marcha se aplican al momento (la venta inmediata solo se elige al empezar).
const SOLO_INICIO = ["ventaInmediata", "ventaPct", "maxPlantilla", "tamMercado", "suplentes"];
export function OpcionesLiga({ j }) {
  const run = useAccion();
  const activa = j.configRaw?.estado === "activa";
  const actual = activa ? j.config : { ...CONFIG_INICIAL, ...(j.configRaw?.opciones || {}) };
  const claves = ["ofertaMaquina", "suplentes", "onceAuto", "capitanAuto", "capitan", "salarios", "salarioPct", "ventaInmediata", "ventaPct"].filter(k => !(activa && SOLO_INICIO.includes(k)));
  const guardar = (k, v) => run(
    () => setDoc(doc(db, "juego/config"), activa ? { [k]: v } : { opciones: { [k]: v } }, { merge: true }),
    "Opción guardada"
  );
  return (
    <Card title="Opciones de la liga">
      {claves.map(k => {
        const o = OPCIONES[k];
        const v = actual[k];
        return (
          <div key={k} className="row pl opcion">
            <label htmlFor={`op-${k}`} className="sub">{o.label}</label>
            {o.tipo === "bool" ? (
              <select id={`op-${k}`} value={v ? "si" : "no"} onChange={e => guardar(k, e.target.value === "si")}><option value="si">Sí</option><option value="no">No</option></select>
            ) : o.tipo === "sel" ? (
              <select id={`op-${k}`} value={v} onChange={e => guardar(k, e.target.value)}>{Object.entries(o.valores).map(([x, t]) => <option key={x} value={x}>{t}</option>)}</select>
            ) : (
              <input id={`op-${k}`} type="number" inputMode="numeric" min={o.min} max={o.max} defaultValue={v} onBlur={e => { const n = Math.max(o.min, Math.min(o.max, +e.target.value || o.min)); e.target.value = n; if (n !== v) guardar(k, n); }} />
            )}
          </div>
        );
      })}
      <Puntuacion actual={actual} guardar={v => guardar("puntuacion", v)} />
      <p className="note">{activa ? "Los cambios se aplican desde ya. Suplentes, mercado, plantilla y venta inmediata solo se eligen antes de empezar." : "Se aplican al pulsar «Jugar»."}</p>
    </Card>
  );
}

// Sistema de puntuación: % de cada fuente (tienen que sumar 100). Atajos con las mezclas más comunes.
function Puntuacion({ actual, guardar }) {
  const inicial = () => Object.fromEntries(Object.keys(FUENTES).map(k => [k, pesosDe(actual)[k] || 0]));
  const [p, setP] = useState(inicial);
  const total = Object.values(p).reduce((a, b) => a + (+b || 0), 0);
  const cambiado = JSON.stringify(p) !== JSON.stringify(inicial());
  const igual = v => Object.keys(FUENTES).every(k => (v[k] || 0) === (+p[k] || 0));
  return (
    <div className="puntuacion">
      <h3>Sistema de puntuación</h3>
      <div className="chips">
        {PRESETS_PUNTUACION.map(([t, v]) => (
          <button key={t} type="button" className={`chip-f ${igual(v) ? "on" : ""}`} onClick={() => setP(Object.fromEntries(Object.keys(FUENTES).map(k => [k, v[k] || 0])))}>{t}</button>
        ))}
      </div>
      {Object.entries(FUENTES).map(([k, t]) => (
        <div key={k} className="row pl opcion">
          <label htmlFor={`pu-${k}`} className="sub">{t}</label>
          <span className="pct"><input id={`pu-${k}`} type="number" inputMode="numeric" min="0" max="100" step="5" value={p[k]} onChange={e => setP({ ...p, [k]: Math.max(0, Math.min(100, Math.round(+e.target.value || 0))) })} /> %</span>
        </div>
      ))}
      <div className={`row pl total ${total === 100 ? "ok" : "bad"}`}><span>Total</span><b>{total} %</b></div>
      {cambiado && <div className="btns"><button className="btn ok" disabled={total !== 100} onClick={() => guardar(p)}>{total === 100 ? "Guardar puntuación" : "Tiene que sumar 100 %"}</button><button className="btn ghost" onClick={() => setP(inicial())}>Deshacer</button></div>}
      <p className="note">Se leen de FutbolFantasy tras cada partido (los cronistas tardan unas horas). Mientras falten, cuenta lo que haya; en directo y si aún no hay ninguna nota, valen provisionalmente los puntos de Mister. Con cronistas, la jornada se cierra cuando han puntuado todos (como mucho 3 días).</p>
    </div>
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
    ["Puntuación", textoPuntuacion(pesosDe(c))],
    ["Capitán", c.capitan ? "Sí (×2)" : "No"],
    ["Huecos del once", c.onceAuto ? "se rellenan solos al empezar la jornada" : "cuentan −4"],
    ["Capitán automático", c.capitan && c.capitanAuto ? "si no eliges, el de mejor media" : "No"],
    ["Banquillo", c.suplentes ? "entra si un titular no juega (misma posición)" : "no puntúa; solo el comodín cambia el once"],
    ["Salarios", c.salarios ? `${c.salarioPct} % por jornada` : "No"],
    ["Venta inmediata", c.ventaInmediata ? `${c.ventaPct} % del valor` : "No"],
    ["Oferta al vender", `a las 5:00 y 17:00 · ${c.ofertaMaquina === "valor" ? "su valor" : "±5 % de su valor"}`],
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
  const cerrar = () => run(() => cerrarLiga(j.codigo, j.me), "Liga cerrada");
  return (
    <Card title="Cerrar liga" className="zona-peligro">
      <p className="note">Vuelve a la sala de espera con el mismo código y los mismos jugadores. Al pulsar «Volver a empezar» se borra todo (equipos, dinero, fichajes).</p>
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
