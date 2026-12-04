// Sin liga abierta: crear una liga nueva, unirse con un código o una invitación, o volver a una de tus ligas.
import { useEffect, useState } from "react";
import { useAccion } from "../../hooks/useAccion.js";
import { codigoDeInvitacion, crearLiga, infoLiga, normalizarCodigo, pinValido, unirseLiga } from "../../services/ligas.js";
import { limpiarNombre } from "../../../shared/reglas.js";
import { CampoPin } from "../../components/CampoPin.jsx";
import { BotonInstalar } from "../../components/Instalar.jsx";
import { ListaLigas } from "../ligas/MisLigas.jsx";
import { PUNTOS, Hero } from "./Hero.jsx";
import { Icono } from "../../components/Iconos.jsx";

// Crear liga, unirse (con código o invitación) y tus ligas.
export function Bienvenida({ j }) {
  const run = useAccion();
  const params = new URLSearchParams(window.location.search);
  const invit = normalizarCodigo(params.get("unirse"));
  const ficha = params.get("i");
  const [porEnlace, setPorEnlace] = useState(!!ficha);
  const [modo, setModo] = useState(invit || ficha ? "unirse" : j.portada || null);
  const [nombreLiga, setNombreLiga] = useState("");
  const [nombre, setNombre] = useState(() => { try { return localStorage.getItem("miNombre") || ""; } catch { return ""; } });
  const [codigo, setCodigo] = useState(invit || "");
  const [previa, setPrevia] = useState(null);
  const [pin, setPin] = useState("");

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
          {(j.misLigas || []).length > 0 && (
            <div className="card">
              <h2>Mis ligas</h2>
              <ListaLigas j={j} alElegir={entrar} />
            </div>
          )}
          <div className="feat">{PUNTOS.map(([ic, t, s]) => <div key={t}><span><Icono n={ic} /></span><b>{t}</b><small>{s}</small></div>)}</div>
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
