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
import { cerrarLiga, enlaceInvitacion, pinValido, ponerPin, reiniciarJugador, salirLiga } from "../services/ligas.js";
import { CampoPin } from "./Landing.jsx";
import { disablePush, enablePush, probarAviso, pushStatus } from "../services/push.js";
import { APP_CLAUSULAS } from "../config/constants.js";
import { CONFIG_INICIAL, CORTO, FUENTES, OPCIONES, PRESETS_PUNTUACION, opcionValida, pesosDe, textoPuntuacion } from "../../shared/reglas.js";

export function Liga({ goTo }) {
  const j = useJuego();
  return (
    <>
      <TuLiga j={j} goTo={goTo} />
      <Movimientos j={j} />
      <TuPin j={j} />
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
function TuLiga({ j, goTo }) {
  const run = useAccion();
  const toast = useToast();
  // Prepara la invitación al abrir, para que «Invitar» comparta al momento.
  useEffect(() => { if (j.codigo && !j.liga?.invitacion) enlaceInvitacion(j.codigo, j.liga).catch(() => {}); }, [j.codigo, j.liga?.invitacion]);
  const compartir = async () => {
    const texto = `Únete a mi liga «${j.liga.nombre}» en La Liguilla`;
    try {
      const enlace = await enlaceInvitacion(j.codigo, j.liga);
      if (navigator.share) await navigator.share({ title: "La Liguilla", text: texto, url: enlace });
      else { await navigator.clipboard.writeText(`${texto}\n${enlace}`); toast("Invitación copiada"); }
    } catch { /* cancelado */ }
  };
  return (
    <Card title={j.liga.nombre}>
      <div className="row"><span className="sub">Código</span><b className="codigo-mini">{j.codigo}</b></div>
      <div className="miembros">{j.miembros.map(m => <span key={m} className="miembro" style={memberStyle(m)}><i />{displayName(m)}{m === j.me && <small> · tú</small>}</span>)}</div>
      <div className="btns">
        <button className="btn ok" onClick={compartir}>Invitar</button>
        <button className="btn ghost" onClick={() => (goTo ? goTo("ligas") : j.irAPortada(null))}>Cambiar de liga</button>
        <button className="btn ghost" onClick={() => run(() => salirLiga(j.uid, j.codigo, j.me), "Has salido de la liga", () => j.cambiarLiga(null))}>Salir</button>
      </div>
    </Card>
  );
}

// Aviso para quien aún no tiene PIN (jugadores de antes del PIN). Sale arriba en cualquier pantalla.
export function PonerPin({ j }) {
  const run = useAccion();
  const [pin, setPin] = useState("");
  return (
    <Card title="Pon tu PIN">
      <p className="note">Así nadie puede entrar como {displayName(j.me)} desde otro móvil. Tu usuario es tu nombre y tu contraseña este PIN.</p>
      <div className="form-liga">
        <CampoPin id="pin-nuevo" valor={pin} cambiar={setPin} etiqueta="Tu PIN" nuevo={false} />
        <button className="btn ok cta" disabled={!pinValido(pin)} onClick={() => run(() => ponerPin(j.codigo, j.me, pin), "PIN guardado", () => setPin(""))}>Guardar PIN</button>
      </div>
    </Card>
  );
}

// Cambiar tu PIN y, si eres admin, reiniciar a quien lo haya olvidado.
function TuPin({ j }) {
  const run = useAccion();
  const [abierto, setAbierto] = useState(false);
  const [pin, setPin] = useState("");
  const [reiniciar, setReiniciar] = useState(null);
  if (!j.liga?.miembros?.[j.me]?.pin) return null;
  const otros = j.esAdmin ? j.miembros.filter(m => m !== j.me) : [];
  return (
    <Card title="Tu PIN">
      {!abierto ? (
        <div className="btns"><button className="btn ghost" onClick={() => setAbierto(true)}>Cambiar PIN</button></div>
      ) : (
        <div className="form-liga">
          <CampoPin id="pin-cambio" valor={pin} cambiar={setPin} etiqueta="PIN nuevo" nuevo={false} />
          <div className="btns">
            <button className="btn ok" disabled={!pinValido(pin)} onClick={() => run(() => ponerPin(j.codigo, j.me, pin), "PIN cambiado", () => { setPin(""); setAbierto(false); })}>Guardar</button>
            <button className="btn ghost" onClick={() => { setPin(""); setAbierto(false); }}>Cancelar</button>
          </div>
        </div>
      )}
      {otros.length > 0 && (
        <>
          <p className="note">¿Alguien ha olvidado su PIN? Reinícialo: se cierra su sesión en sus móviles y vuelve a entrar con su nombre y un PIN nuevo.</p>
          <div className="btns">
            {otros.map(m => reiniciar === m
              ? <button key={m} className="btn bad" onClick={() => run(() => reiniciarJugador(j.codigo, j.me, m, j.liga.miembros[m]?.uids), `${displayName(m)} reiniciado`, () => setReiniciar(null))}>¿Reiniciar a {displayName(m)}? Sí</button>
              : <button key={m} className="btn ghost sm" onClick={() => setReiniciar(m)}>Reiniciar a {displayName(m)}</button>)}
          </div>
        </>
      )}
    </Card>
  );
}

function Movimientos({ j }) {
  const [rows, setRows] = useState([]);
  // Solo tus movimientos: los de los demás no se pueden leer.
  useEffect(() => (j.me ? watchCollection("juegoMovs", setRows, () => setRows([]), { filtro: ["member", j.me] }) : undefined), [j.me]);
  const mios = [...rows].sort((a, b) => (b.ts || 0) - (a.ts || 0)).slice(0, 40);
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

// Avisos al móvil de La Liguilla: se activan aquí, en cada móvil, y valen para todas tus ligas.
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

// Opciones de la liga (solo admin). En la sala de espera se eligen todas las reglas para el arranque;
// con la liga en marcha solo se tocan las que no mueven dinero de nadie.
const GRUPOS = [
  ["Dinero", ["saldoInicial", "pujaExtraPct", "salarios", "salarioPct", "ventaInmediata", "ventaPct"]],
  ["Mercado", ["tamMercado", "cierreHora", "ofertaMaquina", "maxPlantilla", "ofertaHoras"]],
  ["Cláusulas", ["clausulaPct", "subidaPct", "blindajeHoras", "clausulasEnJornada"]],
  ["Jornada", ["capitan", "capitanAuto", "onceAuto", "suplentes", "comodines", "negativoCero"]],
  ["Premios", ["premio1", "premioPaso", "premioMin", "premioIdeal"]]
];
const EN_JUEGO = ["ofertaMaquina", "onceAuto", "capitanAuto", "capitan", "salarios", "salarioPct"];
const M = n => (n / 1e6).toLocaleString("es-ES", { maximumFractionDigits: 1 });

function Opcion({ k, v, guardar }) {
  const o = OPCIONES[k];
  const id = `op-${k}`;
  let control;
  if (o.tipo === "bool") control = <select id={id} value={v ? "si" : "no"} onChange={e => guardar(k, e.target.value === "si")}><option value="si">Sí</option><option value="no">No</option></select>;
  else if (o.tipo === "sel") control = <select id={id} value={v} onChange={e => guardar(k, e.target.value)}>{Object.entries(o.valores).map(([x, t]) => <option key={x} value={x}>{t}</option>)}</select>;
  else {
    const mill = o.tipo === "millones";
    control = (
      <input key={`${k}-${v}`} id={id} type="number" inputMode="decimal" min={mill ? o.min / 1e6 : o.min} max={mill ? o.max / 1e6 : o.max} step={mill ? o.paso / 1e6 : 1}
        defaultValue={mill ? v / 1e6 : v}
        onBlur={e => {
          const n = opcionValida(k, mill ? (+e.target.value.replace(",", ".") || 0) * 1e6 : +e.target.value || 0);
          e.target.value = mill ? n / 1e6 : n;
          if (n !== v) guardar(k, n);
        }} />
    );
  }
  return <div className="row pl opcion"><label htmlFor={id} className="sub">{o.label}</label>{control}</div>;
}

export function OpcionesLiga({ j }) {
  const run = useAccion();
  const activa = j.configRaw?.estado === "activa";
  const actual = activa ? j.config : { ...CONFIG_INICIAL, ...(j.configRaw?.opciones || {}) };
  const guardar = (k, v) => run(
    () => setDoc(doc(db, "juego/config"), activa ? { [k]: v, cambiadaPor: j.me } : { opciones: { [k]: v }, cambiadaPor: j.me }, { merge: true }),
    "Opción guardada"
  );
  const premios = Array.from({ length: 5 }, (_, i) => Math.max(actual.premioMin, actual.premio1 - i * actual.premioPaso));
  return (
    <Card title="Opciones de la liga">
      {!activa && <p className="note" style={{ marginTop: 0 }}>Elige las reglas a tu gusto: se aplican al pulsar «Jugar». Con la liga en marcha solo se podrán cambiar por votación.</p>}
      {GRUPOS.map(([titulo, claves]) => {
        const ks = activa ? claves.filter(k => EN_JUEGO.includes(k)) : claves;
        if (!ks.length) return null;
        return (
          <div key={titulo} className="op-grupo">
            <h3>{titulo}</h3>
            {ks.map(k => <Opcion key={k} k={k} v={actual[k]} guardar={guardar} />)}
            {titulo === "Premios" && <p className="note">Por puesto: {premios.map(M).join(" · ")}… M (mínimo {M(actual.premioMin)} M) + {M(actual.premioIdeal)} M por titular en el once ideal.</p>}
          </div>
        );
      })}
      <Puntuacion actual={actual} guardar={v => guardar("puntuacion", v)} />
      <p className="note">{activa ? "Los cambios se aplican desde ya. El resto de reglas solo se cambian por votación." : "Se aplican al pulsar «Jugar»."}</p>
    </Card>
  );
}

// Sistema de puntuación por grupos, como una operación: cada grupo vale un % del total y dentro
// cada fuente un % del grupo. Los grupos tienen que sumar 100 y cada grupo por dentro también.
const igualar = claves => {
  const n = claves.length, base = Math.floor(100 / n);
  return Object.fromEntries(claves.map((k, i) => [k, base + (i < 100 - base * n ? 1 : 0)]));
};
const copia = e => e.grupos.map(g => ({ peso: g.peso, fuentes: { ...g.fuentes } }));

function Puntuacion({ actual, guardar }) {
  const inicial = () => copia(pesosDe(actual));
  const [grupos, setGrupos] = useState(inicial);
  const cambiar = (i, g) => setGrupos(grupos.map((x, k) => (k === i ? g : x)));
  const total = grupos.reduce((a, g) => a + (+g.peso || 0), 0);
  const sumaDentro = g => Object.values(g.fuentes).reduce((a, b) => a + (+b || 0), 0);
  const valido = total === 100 && grupos.length > 0 && grupos.every(g => Object.keys(g.fuentes).length && sumaDentro(g) === 100);
  const cambiado = JSON.stringify(grupos) !== JSON.stringify(inicial());
  const esquema = { grupos: grupos.filter(g => +g.peso > 0 && Object.keys(g.fuentes).length) };
  const igualA = e => JSON.stringify(copia(e)) === JSON.stringify(grupos);
  return (
    <div className="puntuacion">
      <h3>Sistema de puntuación</h3>
      <div className="chips">
        {PRESETS_PUNTUACION.map(([t, e]) => <button key={t} type="button" className={`chip-f ${igualA(e) ? "on" : ""}`} onClick={() => setGrupos(copia(e))}>{t}</button>)}
      </div>
      {grupos.map((g, i) => {
        const dentro = Object.keys(g.fuentes);
        const toggle = k => {
          const nuevas = dentro.includes(k) ? dentro.filter(x => x !== k) : [...dentro, k];
          cambiar(i, { ...g, fuentes: nuevas.length ? igualar(nuevas) : {} });
        };
        return (
          <div key={i} className="grupo">
            <div className="grupo-cab">
              <b>Grupo {i + 1}</b>
              <span className="pct"><input aria-label={`Peso del grupo ${i + 1}`} type="number" inputMode="numeric" min="0" max="100" value={g.peso} onChange={e => cambiar(i, { ...g, peso: Math.max(0, Math.min(100, Math.round(+e.target.value || 0))) })} /> % del total</span>
              {grupos.length > 1 && <button type="button" className="btn ghost sm" aria-label={`Quitar grupo ${i + 1}`} onClick={() => setGrupos(grupos.filter((_, k) => k !== i))}>✕</button>}
            </div>
            <div className="chips">
              {Object.keys(FUENTES).map(k => <button key={k} type="button" className={`chip-f ${dentro.includes(k) ? "on" : ""}`} aria-pressed={dentro.includes(k)} onClick={() => toggle(k)}>{CORTO[k]}</button>)}
            </div>
            {dentro.length > 1 && (
              <>
                {dentro.map(k => (
                  <div key={k} className="row pl opcion">
                    <label htmlFor={`g${i}-${k}`} className="sub">{FUENTES[k]}</label>
                    <span className="pct"><input id={`g${i}-${k}`} type="number" inputMode="numeric" min="1" max="100" value={g.fuentes[k]} onChange={e => cambiar(i, { ...g, fuentes: { ...g.fuentes, [k]: Math.max(0, Math.min(100, Math.round(+e.target.value || 0))) } })} /> %</span>
                  </div>
                ))}
                <div className={`row pl total ${sumaDentro(g) === 100 ? "ok" : "bad"}`}><span className="sub">Dentro del grupo</span><b>{sumaDentro(g)} %</b></div>
              </>
            )}
            {!dentro.length && <p className="note err">Elige al menos una fuente.</p>}
          </div>
        );
      })}
      {grupos.length < 4 && <div className="btns"><button type="button" className="btn ghost sm" onClick={() => setGrupos([...grupos, { peso: 0, fuentes: { sofascore: 100 } }])}>+ Añadir grupo</button></div>}
      <div className={`row pl total ${total === 100 ? "ok" : "bad"}`}><span>Total de los grupos</span><b>{total} %</b></div>
      {esquema.grupos.length > 0 && <p className="formula">Puntos = {textoPuntuacion(esquema)}</p>}
      {cambiado && <div className="btns"><button className="btn ok" disabled={!valido} onClick={() => guardar({ grupos: esquema.grupos })}>{valido ? "Guardar puntuación" : "Los % tienen que sumar 100"}</button><button className="btn ghost" onClick={() => setGrupos(inicial())}>Deshacer</button></div>}
      <p className="note">Se leen de FutbolFantasy tras cada partido (los cronistas tardan unas horas). Si dentro de un grupo falta una nota, cuentan las que haya; en directo y si aún no hay ninguna, valen provisionalmente los puntos de Mister. La jornada se cierra cuando han puntuado todos (como mucho 3 días).</p>
    </div>
  );
}

function Reglas({ j }) {
  const c = j.config;
  const items = [
    ["Saldo inicial", formatMillions(c.saldoInicial)],
    ["Mercado", `${c.tamMercado} jugadores · 48 h · cierra a las ${c.cierreHora}:00`],
    ["Puja máxima", `saldo + ${c.pujaExtraPct} % de tu plantilla`],
    ["Cláusula", `${(c.clausulaPct / 100).toLocaleString("es-ES")} × su valor · cada subida +${c.subidaPct} % y cuesta el doble`],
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
    ["Premios", `${Array.from({ length: 5 }, (_, i) => M(Math.max(c.premioMin, c.premio1 - i * c.premioPaso))).join(" · ")} M${c.premioIdeal ? ` + ${M(c.premioIdeal)} M por once ideal` : ""}`],
    ["Saldo", c.negativoCero ? "en positivo 1 h antes del primer partido o 0 puntos" : "puedes jugar en negativo"],
    ["Alineación", "bloqueada con la jornada en juego"],
    ["Comodín", c.comodines ? `${c.comodines} cambio${c.comodines === 1 ? "" : "s"} por temporada en juego, solo en positivo` : "No"],
    ["Clausulazos", c.clausulasEnJornada ? "también con la jornada en juego" : "cerrados con la jornada en juego"],
    ["Ofertas", `entre vosotros, caducan a las ${c.ofertaHoras} h`]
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
