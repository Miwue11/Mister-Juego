// Piezas pequeñas de interfaz del juego.
import { useEffect, useState } from "react";
import { MISTER_CDN } from "../config/constants.js";
import { POS, nivelPts } from "../../shared/reglas.js";
import { displayName, formatMillions } from "../lib/format.js";
import { memberStyle } from "../lib/members.js";
import { useJuego } from "../state/JuegoProvider.jsx";
import { doc, setDoc } from "firebase/firestore";
import { db } from "../config/firebase.js";
import { watchDoc } from "../services/store.js";
import { PuntosJornadas, ValorGrafica } from "./Graficas.jsx";
import { HojaPartido } from "../sections/jornada/HojaPartido.jsx";

const cdn = u => (typeof u === "string" && u.startsWith(MISTER_CDN) ? u : null);

// Foto del jugador: primero la de FutbolFantasy (la de esta temporada, con la camiseta actual);
// si no hay o falla, la de Mister; y si tampoco, el hueco.
export function Foto({ p, grande = false }) {
  const j = useJuego();
  const [fallos, setFallos] = useState(0);
  const ff = j?.fotos?.[p?.id];
  useEffect(() => setFallos(0), [p?.id, ff]);
  const urls = [
    ff ? (grande ? ff.replace("/thumb/150x150/", "/thumb/300x300/") : ff) : null,
    cdn(p?.f) || (p?.id ? `${MISTER_CDN}file/cdn-common/players/${encodeURIComponent(p.id)}.png` : null)
  ].filter(Boolean);
  const url = urls[fallos];
  if (!url) return <div className="ph" aria-hidden="true" />;
  // Las de FutbolFantasy son de medio cuerpo: se recortan a la cara dentro del círculo.
  if (ff && fallos === 0) return <span className="ph ph-ff"><img alt="" loading="lazy" src={url} onError={() => setFallos(f => f + 1)} /></span>;
  return <img className="ph" alt="" loading="lazy" src={url} onError={() => setFallos(f => f + 1)} />;
}

// Escudo del equipo: el de la tabla de LaLiga que guarda la app de cláusulas (jornada/laliga) y, si no, el del CDN de Mister.
export function Escudo({ eq, esc, size = 18 }) {
  const j = useJuego();
  const [bad, setBad] = useState(false);
  const tabla = j?.laliga?.equipos?.[eq]?.escudo;
  const url = cdn(esc) || (typeof tabla === "string" && tabla.startsWith("https://") ? tabla : null) || (eq ? `${MISTER_CDN}file/cdn-common/teams/${eq}.png` : null);
  useEffect(() => setBad(false), [url]);
  if (!url || bad) return null;
  return <img className="crest" alt="" width={size} height={size} src={url} onError={() => setBad(true)} />;
}

// Puntos en su caja de color (escala Comuniazo).
export const Pts = ({ v, className = "" }) => <b className={`ptsc ${nivelPts(v)} ${className}`}>{v == null ? "–" : String(v).replace(".", ",")}</b>;

export const PosTag = ({ pos }) => <span className={`tag pos p${pos}`}>{POS[pos] || "?"}</span>;
export const Miembro = ({ m }) => m ? <span className="tag own" style={memberStyle(m)}>{displayName(m)}</span> : null;

// Barras de racha: últimas 5 jornadas (gris si no jugó).
export function Racha({ r, numeros }) {
  if (!r?.length) return null;
  return (
    <span className={`racha ${numeros ? "num" : ""}`} aria-label={`Últimas jornadas: ${r.map(x => x ?? "–").join(", ")}`}>
      {r.map((x, i) => (
        <i key={i} className={nivelPts(x)}
          style={{ height: numeros ? undefined : `${x == null ? 3 : Math.max(3, Math.min(16, 3 + x))}px` }}>{numeros ? (x ?? "–") : null}</i>
      ))}
    </span>
  );
}

// Subida o bajada de hoy, como en Mister: flecha verde arriba o roja abajo con la cantidad.
export const Delta = ({ v, vp }) => {
  const d = (+v || 0) - (+vp || 0);
  if (!vp || !d) return null;
  const txt = Math.abs(d) >= 1e6 ? formatMillions(Math.abs(d)) : `${Math.abs(d).toLocaleString("es-ES")}`;
  return <span className={`delta ${d > 0 ? "up" : "down"}`} aria-label={`${d > 0 ? "Sube" : "Baja"} ${txt} hoy`}><i aria-hidden="true">{d > 0 ? "▲" : "▼"}</i>{txt}</span>;
};

export function Rival({ eq }) {
  const j = useJuego();
  const r = j?.rivales?.[eq];
  if (!r || r.estado === "played") return null;
  return <span className="rival" title="Próximo rival">{r.casa ? "vs" : "@"} <Escudo eq={r.rival} size={14} /></span>;
}

// Fila de jugador al estilo Mister: foto con puesto, nombre, equipo y rival, racha, puntos y media; a la derecha lo que haga falta.
// Semáforo del jugador: rojo lesionado, ámbar no jugó la última jornada, verde jugó.
export function estadoJugador(p) {
  if (!p) return null;
  if (p.les) return ["rojo", `Lesionado: ${p.les}`];
  const r = p.r || [];
  if (!r.length) return null;
  return r[r.length - 1] == null ? ["ambar", "No jugó la última jornada"] : ["verde", "Jugó la última jornada"];
}
export function Semaforo({ p }) {
  const e = estadoJugador(p);
  return e ? <span className={`semaforo ${e[0]}`} role="img" aria-label={e[1]} title={e[1]} /> : null;
}

export function Jugador({ p, sub, right, onClick, className = "" }) {
  return (
    <button type="button" className={`jrow ${className}`} onClick={onClick}>
      <span className="jfoto"><Foto p={p} /><PosTag pos={p.pos} /><Semaforo p={p} /></span>
      <span className="jrow-main">
        <span className="pn">{p.n || p.nombre || p.id}</span>
        <span className="sub"><Escudo eq={p.eq} esc={p.esc} size={14} /><Rival eq={p.eq} />{sub}</span>
      </span>
      <Racha r={p.r} />
      <span className="jpts"><b>{p.pts ?? "–"}</b><small>{p.avg != null ? String(p.avg).replace(".", ",") : ""}</small></span>
      <span className="jrow-r">{right}<Delta v={p.v} vp={p.vp} /></span>
    </button>
  );
}

// Ficha completa del jugador (como la de Mister): cabecera tipo marcador, cifras, próximo partido,
// puntos de todas las jornadas y evolución del valor. El historial sale de fichas/m{id}; si aún no
// existe, se pide a la app de cláusulas (fichasPedidas) y aparece en su siguiente lectura.
export function Ficha({ p, valor }) {
  const j = useJuego();
  const [verJ, setVerJ] = useState(null);
  const [ficha, setFicha] = useState(undefined);
  useEffect(() => {
    if (!p?.id) return;
    return watchDoc("fichas/m" + p.id, d => {
      setFicha(d || null);
      if (!d) setDoc(doc(db, "fichasPedidas", String(p.id)), { ts: Date.now() }).catch(() => {});
    }, () => setFicha(null));
  }, [p?.id]);
  const prox = ficha?.proximo?.ts > Date.now() ? ficha.proximo : null;
  const r0 = j?.rivales?.[p.eq];
  const r = r0 && r0.estado !== "played" ? r0 : null;
  const partido = prox ? { local: prox.local, visitante: prox.visitante, ts: prox.ts } : r ? { local: r.casa ? p.eq : r.rival, visitante: r.casa ? r.rival : p.eq, ts: r.ts } : null;
  const dueno = j?.fichajes?.[p.id]?.dueno;
  return (
    <div className="ficha">
      <div className="ficha-band">
        <span className="jfoto big"><Foto p={p} grande /><PosTag pos={p.pos} /></span>
        <div className="ficha-id">
          <b className="ficha-nom">{p.n}</b>
          <span className="sub"><Escudo eq={p.eq} esc={p.esc} size={16} />{ficha?.edad ? <span>{ficha.edad} años</span> : null}{ficha?.altura ? <span>{ficha.altura} cm</span> : null}{dueno && <Miembro m={dueno} />}</span>
          {(p.les || ficha?.lesion) && <span className="les-t">✚ {ficha?.lesion || p.les}</span>}
        </div>
      </div>
      <div className="cifras">
        <div><span className="k">Valor</span><b>{formatMillions(valor ?? p.v)}</b><Delta v={p.v} vp={p.vp} /></div>
        <div><span className="k">Puntos</span><b>{p.pts ?? "–"}</b><small>{ficha?.partidos != null ? `${ficha.partidos} partidos` : ""}</small></div>
        <div><span className="k">Media</span><b>{p.avg != null ? String(p.avg).replace(".", ",") : "–"}</b><small>{ficha?.goles != null ? `${ficha.goles} goles` : ""}</small></div>
      </div>
      {partido && (
        <div className="partido">
          <Escudo eq={partido.local} size={22} /><span className="vs">vs</span><Escudo eq={partido.visitante} size={22} />
          <span className="sub">{new Date(partido.ts).toLocaleString("es-ES", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Madrid" })}</span>
        </div>
      )}
      {verJ && <HojaPartido n={verJ} jugador={p.id} eq={p.eq} onClose={() => setVerJ(null)} />}
      {ficha?.jornadas?.length ? <PuntosJornadas jornadas={ficha.jornadas} onJornada={setVerJ} /> : p.r?.length > 0 && <div className="ficha-racha"><span className="k">Últimas jornadas</span><Racha r={p.r} numeros /></div>}
      {ficha?.valores?.length > 1 && <ValorGrafica valores={ficha.valores} />}
      {ficha === null && <p className="note">Pidiendo el historial a Mister: aparece en unos minutos.</p>}
    </div>
  );
}

// Mientras haya una hoja abierta, la página de detrás no se mueve (también en iPhone).
let hojasAbiertas = 0, scrollGuardado = 0;
export function bloquearFondo() {
  if (hojasAbiertas++ > 0) return;
  scrollGuardado = window.scrollY;
  Object.assign(document.body.style, { position: "fixed", top: `-${scrollGuardado}px`, left: "0", right: "0", overflow: "hidden" });
}
export function soltarFondo() {
  if (--hojasAbiertas > 0) return;
  Object.assign(document.body.style, { position: "", top: "", left: "", right: "", overflow: "" });
  window.scrollTo(0, scrollGuardado);
}

export function Hoja({ onClose, children, title }) {
  useEffect(() => {
    const k = e => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  useEffect(() => { bloquearFondo(); return soltarFondo; }, []);
  return (
    <div className="hoja-bg" onClick={onClose}>
      <div className="hoja" role="dialog" aria-modal="true" onClick={e => e.stopPropagation()}>
        <div className="row"><h2>{title}</h2><button className="btn ghost sm" onClick={onClose}>Cerrar</button></div>
        {children}
      </div>
    </div>
  );
}

export function useAhora(cada = 1000) {
  const [t, setT] = useState(Date.now());
  useEffect(() => { const i = setInterval(() => setT(Date.now()), cada); return () => clearInterval(i); }, [cada]);
  return t;
}

export function Cuenta({ hasta }) {
  const ahora = useAhora();
  const s = Math.max(0, Math.round((hasta - ahora) / 1000));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60;
  if (!hasta) return null;
  if (s === 0) return <span>cerrando…</span>;
  return <span className="mono">{h ? `${h} h ` : ""}{m} min{h ? "" : ` ${x} s`}</span>;
}

export const M = ({ v }) => <b className="mono">{formatMillions(v)}</b>;

export function Dato({ k, v, cls = "" }) {
  return <div className={`dato ${cls}`}><span className="k">{k}</span><span className="n">{v}</span></div>;
}

// Confirmación con resumen de dinero antes de una acción con dinero (prevención de errores).
export function Confirmar({ lineas, okLabel, onOk, onCancel, peligro }) {
  return (
    <div className="confirmar" role="alertdialog" aria-label={okLabel}>
      {lineas.map(([k, v, cls]) => <div key={k} className="row"><span className="k">{k}</span><b className={cls || ""}>{v}</b></div>)}
      <div className="btns">
        <button className={`btn ${peligro ? "bad-solid" : "ok"} cta`} onClick={onOk}>{okLabel}</button>
        <button className="btn ghost" onClick={onCancel}>Cancelar</button>
      </div>
    </div>
  );
}

// Barra de dinero (como Mister): saldo actual, saldo futuro (pujas y ventas aceptadas) y puja máxima.
export function BarraSaldo() {
  const j = useJuego();
  if (!j?.miEquipo) return null;
  const cls = v => (v < 0 ? "neg" : "");
  return (
    <div className="barra-saldo" role="status" aria-label="Tu dinero">
      <div><b className={cls(j.miEquipo.saldo)}>{fmtEuros(j.miEquipo.saldo)}</b><span>Saldo actual</span></div>
      <div><b className={cls(j.saldoFuturo)}>{fmtEuros(j.saldoFuturo)}</b><span>Saldo futuro</span></div>
      <div><b>{fmtEuros(j.pujaMax)}</b><span>Puja máxima</span></div>
    </div>
  );
}
const fmtEuros = v => Math.round(+v || 0).toLocaleString("es-ES");
