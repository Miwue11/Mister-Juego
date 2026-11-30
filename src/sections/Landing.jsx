// Portada: sin liga → Crear o Unirse (y tus ligas); con liga sin arrancar → sala de espera con el código.
import { useEffect, useState } from "react";
import { useAccion } from "../hooks/useAccion.js";
import { displayName } from "../lib/format.js";
import { memberStyle } from "../lib/members.js";
import { arrancarLiga, codigoDeInvitacion, crearLiga, enlaceInvitacion, infoLiga, normalizarCodigo, pinValido, salirLiga, unirseLiga } from "../services/ligas.js";
import { limpiarNombre } from "../../shared/reglas.js";
import { useJuego } from "../state/JuegoProvider.jsx";
import { useToast } from "../state/ToastProvider.jsx";
import { Avisos, OpcionesLiga } from "./Liga.jsx";
import { BotonInstalar } from "../components/Instalar.jsx";

const PUNTOS = [
  ["💰", "50 M", "para empezar"],
  ["🕔", "17:00", "cierra el mercado"],
  ["🔒", "Cláusulas", "subir cuesta el doble"],
  ["🤝", "Ofertas", "y cesiones"],
  ["🏆", "Premios", "cada jornada"],
  ["🗳️", "Votos", "para cambiar reglas"]
];

export function Landing() {
  const j = useJuego();
  if (j.codigo && j.liga && j.me) return <Sala j={j} />;
  return <Bienvenida j={j} />;
}

function Hero({ titulo, texto }) {
  return (
    <section className="hero">
      <div className="hero-ball" aria-hidden="true">⚽</div>
      <h2>{titulo}</h2>
      {texto && <p>{texto}</p>}
    </section>
  );
}

function Bienvenida({ j }) {
  const run = useAccion();
  const params = new URLSearchParams(window.location.search);
  const invit = normalizarCodigo(params.get("unirse"));
  const ficha = params.get("i");
  const [porEnlace, setPorEnlace] = useState(!!ficha);
  const [modo, setModo] = useState(invit || ficha ? "unirse" : null);
  const [nombreLiga, setNombreLiga] = useState("");
  const [nombre, setNombre] = useState(() => { try { return localStorage.getItem("miNombre") || ""; } catch { return ""; } });
  const [codigo, setCodigo] = useState(invit || "");
  const [previa, setPrevia] = useState(null);
  const [pin, setPin] = useState("");
  const [ligas, setLigas] = useState([]);

  // Enlace de invitación (?i=…): se traduce a la liga sin enseñar el código y se limpia la barra de direcciones.
  useEffect(() => {
    if (!ficha) return;
    let vivo = true;
    codigoDeInvitacion(ficha).then(c => {
      if (!vivo) return;
      if (c) setCodigo(c); else { setPorEnlace(false); setPrevia(false); }
      window.history.replaceState(null, "", window.location.pathname);
    }).catch(() => vivo && setPorEnlace(false));
    return () => { vivo = false; };
  }, []);
  useEffect(() => {
    const c = normalizarCodigo(codigo);
    if (c.length !== 6) { setPrevia(null); return; }
    let vivo = true;
    infoLiga(c).then(l => vivo && setPrevia(l || false)).catch(() => vivo && setPrevia(false));
    return () => { vivo = false; };
  }, [codigo]);
  useEffect(() => {
    let vivo = true;
    Promise.all((j.misLigas || []).map(c => infoLiga(c).then(l => l && { c, l }))).then(r => vivo && setLigas(r.filter(Boolean)));
    return () => { vivo = false; };
  }, [JSON.stringify(j.misLigas)]);

  const recordar = n => { try { localStorage.setItem("miNombre", n); } catch { /* nada */ } };
  const entrar = c => { if (window.location.search) window.history.replaceState(null, "", window.location.pathname); j.cambiarLiga(c); };
  const crear = () => run(async () => { recordar(nombre); return crearLiga(j.uid, nombreLiga, nombre, pin); }, "Liga creada", c => entrar(c));
  const unirse = () => run(async () => { recordar(nombre); return unirseLiga(j.uid, codigo, nombre, pin); }, "Dentro de la liga", r => { setPin(""); entrar(r.codigo); });
  // ¿Ese nombre ya está en la liga? Entonces es entrar desde otro móvil con su PIN.
  const existe = !!(previa && previa.miembros?.[limpiarNombre(nombre)]);

  return (
    <div className="landing">
      <Hero titulo="Vuestra liga, vuestras reglas" texto="Mercado con pujas, clausulazos y jornadas puntuadas por cronistas y SofaScore, a vuestro gusto." />
      {!modo && (
        <>
          <div className="entrada">
            <button className="entrada-btn crear" onClick={() => setModo("crear")}><b>Crear liga</b><small>Te damos un código para invitar</small></button>
            <button className="entrada-btn" onClick={() => setModo("unirse")}><b>Unirse</b><small>Con el código de un amigo</small></button>
          </div>
          <div className="btns center"><BotonInstalar className="btn ghost sm inst-btn" /></div>
          {ligas.length > 0 && (
            <div className="card">
              <h2>Tus ligas</h2>
              {ligas.map(({ c, l }) => {
                const yo = Object.entries(l.miembros || {}).find(([, m]) => (m.uids || []).includes(j.uid))?.[0];
                return (
                  <button key={c} className="liga-fila" onClick={() => entrar(c)}>
                    <span><b>{l.nombre}</b><small>{Object.keys(l.miembros || {}).length} jugador{Object.keys(l.miembros || {}).length === 1 ? "" : "es"}{yo ? ` · eres ${yo}` : ""}</small></span>
                    <span className="codigo-mini">{c}</span>
                  </button>
                );
              })}
            </div>
          )}
          <div className="feat">{PUNTOS.map(([ic, t, s]) => <div key={t}><span>{ic}</span><b>{t}</b><small>{s}</small></div>)}</div>
        </>
      )}
      {modo === "crear" && (
        <div className="card form-liga">
          <h2>Crear liga</h2>
          <label htmlFor="nl">Nombre de la liga</label>
          <input id="nl" value={nombreLiga} onChange={e => setNombreLiga(e.target.value)} maxLength={30} placeholder="Liga de los domingos" autoFocus />
          <label htmlFor="tn">Tu nombre en la liga</label>
          <input id="tn" value={nombre} onChange={e => setNombre(e.target.value)} maxLength={18} placeholder="Miguel" autoComplete="username" />
          <CampoPin id="pn" valor={pin} cambiar={setPin} nuevo />
          <button className="btn ok cta" disabled={!nombreLiga.trim() || !nombre.trim() || !pinValido(pin)} onClick={crear}>Crear y obtener código</button>
          <button className="btn ghost cta2" onClick={() => setModo(null)}>Volver</button>
        </div>
      )}
      {modo === "unirse" && (
        <div className="card form-liga">
          <h2>Unirse a una liga</h2>
          {porEnlace ? (
            <p className="note">{previa ? "Te han invitado a esta liga:" : "Abriendo la invitación…"}</p>
          ) : (
            <>
              <label htmlFor="cod">Código</label>
              <input id="cod" className="input-codigo" value={codigo} onChange={e => setCodigo(normalizarCodigo(e.target.value))} placeholder="K7P2QX" autoCapitalize="characters" autoComplete="off" autoFocus={!invit} />
            </>
          )}
          {previa && <p className="note ok">{previa.nombre} · {Object.keys(previa.miembros || {}).length} jugador{Object.keys(previa.miembros || {}).length === 1 ? "" : "es"}: {Object.keys(previa.miembros || {}).join(", ")}</p>}
          {previa === false && <p className="note warn">{ficha ? "Esta invitación no es válida. Pide otra o escribe el código." : "No hay ninguna liga con ese código."}</p>}
          <label htmlFor="tn2">Tu nombre en la liga</label>
          <input id="tn2" value={nombre} onChange={e => setNombre(e.target.value)} maxLength={18} placeholder="Jaime" autoFocus={!!(invit || ficha)} autoComplete="username" />
          {existe && <p className="note">Ya hay un {limpiarNombre(nombre)} en esta liga. Si eres tú desde otro móvil, pon tu PIN; si no, usa otro nombre.</p>}
          <CampoPin id="pn2" valor={pin} cambiar={setPin} nuevo={!existe} />
          <button className="btn ok cta" disabled={!previa || !nombre.trim() || !pinValido(pin)} onClick={unirse}>{existe ? `Entrar como ${limpiarNombre(nombre)}` : "Unirme"}</button>
          <button className="btn ghost cta2" onClick={() => { setModo(null); setPorEnlace(false); }}>Volver</button>
        </div>
      )}
    </div>
  );
}

// Campo del PIN: al crear o unirte lo eliges; desde otro móvil lo escribes (como una contraseña).
export function CampoPin({ id, valor, cambiar, nuevo, etiqueta }) {
  const [ver, setVer] = useState(false);
  return (
    <>
      <label htmlFor={id}>{etiqueta || (nuevo ? "Crea tu PIN" : "Tu PIN")}</label>
      <div className="pin-campo">
        <input id={id} type={ver ? "text" : "password"} value={valor} onChange={e => cambiar(e.target.value.replace(/\s/g, ""))}
          maxLength={30} placeholder={nuevo ? "Mínimo 4 números o letras" : "••••"} autoComplete={nuevo ? "new-password" : "current-password"} />
        <button type="button" className="btn ghost sm" onClick={() => setVer(v => !v)} aria-label={ver ? "Ocultar PIN" : "Ver PIN"}>{ver ? "Ocultar" : "Ver"}</button>
      </div>
      {nuevo && <p className="note">Tu usuario es tu nombre y tu contraseña este PIN: te lo pedirá para entrar desde otro móvil. Nadie más lo ve.</p>}
    </>
  );
}

// Sala de espera: el código para invitar, quién se ha unido y el botón de arrancar (solo el creador).
function Sala({ j }) {
  const run = useAccion();
  const toast = useToast();
  const [seguro, setSeguro] = useState(false);
  const estado = j.configRaw?.estado;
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
  const copiar = async () => { try { await navigator.clipboard.writeText(j.codigo); toast("Código copiado"); } catch { toast(j.codigo); } };
  const miembros = j.miembros;
  return (
    <div className="landing">
      <Hero titulo={j.liga.nombre} texto={j.configRaw?.cerrada ? "Liga cerrada. Podéis volver a empezar cuando queráis." : "Comparte el código y, cuando estéis todos, a jugar."} />
      <div className="codigo-card">
        <span className="k">Código de la liga</span>
        <button className="codigo" onClick={copiar} aria-label={`Copiar código ${j.codigo}`}>{j.codigo.split("").map((c, i) => <span key={i}>{c}</span>)}</button>
        <button className="btn ok cta" onClick={compartir}>Invitar</button>
      </div>
      <div className="card">
        <div className="row"><h2>Jugadores</h2><span className="sub">{miembros.length}</span></div>
        <div className="miembros">
          {miembros.map(m => <span key={m} className="miembro" style={memberStyle(m)}><i />{displayName(m)}{j.liga.miembros[m]?.admin && <small> · crea</small>}{m === j.me && <small> · tú</small>}</span>)}
        </div>
      </div>
      <Avisos j={j} />
      {j.esAdmin && estado !== "arrancar" && <OpcionesLiga j={j} />}
      {estado === "arrancar" ? (
        <div className="card empty"><b>Arrancando…</b><br /><span className="sub">En unos minutos se abre el mercado.</span></div>
      ) : j.esAdmin ? (
        <div className="btns center">
          {!seguro
            ? <button className="btn ok play" onClick={() => setSeguro(true)}>{j.configRaw?.cerrada ? "Volver a empezar" : "Jugar"}</button>
            : <button className="btn ok play" onClick={() => run(() => arrancarLiga(j.codigo, j.me), "¡En marcha!")}>¿Empezamos con {miembros.length}? Sí</button>}
        </div>
      ) : (
        <p className="note center">Esperando a que {Object.keys(j.liga.miembros).find(m => j.liga.miembros[m].admin) || "el creador"} arranque la liga.</p>
      )}
      <div className="btns center">
        <button className="btn ghost sm" onClick={() => j.cambiarLiga(null)}>Mis ligas</button>
        <BotonInstalar className="btn ghost sm" />
        <button className="btn ghost sm" onClick={() => run(() => salirLiga(j.uid, j.codigo, j.me), "Has salido de la liga", () => j.cambiarLiga(null))}>Salir de esta liga</button>
      </div>
    </div>
  );
}
