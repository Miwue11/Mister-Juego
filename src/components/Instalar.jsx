// «Instalar en tu móvil»: según el aparato, APK de Android, pasos en iPhone o instalar en el ordenador.
import { useEffect, useState } from "react";
import { Hoja } from "./ui.jsx";

export const APK_URL = "https://github.com/Miwue11/Mister-Juego/releases/download/apk/la-liguilla.apk";
// Enlace de invitación de Firebase App Distribution (avisa de versiones nuevas). Vacío: solo descarga directa.
export const BETA_URL = "";

// El navegador solo avisa una vez de que se puede instalar: lo guardamos desde el arranque.
let aviso = null;
const oyentes = new Set();
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); aviso = e; oyentes.forEach(f => f()); });
  window.addEventListener("appinstalled", () => { aviso = null; oyentes.forEach(f => f()); });
}

// Qué tipo de móvil u ordenador es (para dar los pasos de instalación correctos).
export function aparato() {
  const ua = navigator.userAgent || "";
  if (/android/i.test(ua)) return "android";
  if (/iphone|ipad|ipod/i.test(ua) || (/macintosh/i.test(ua) && navigator.maxTouchPoints > 1)) return "iphone";
  return "pc";
}

// ¿La app ya está abierta como instalada (pantalla completa)?
export function yaInstalada() {
  return window.matchMedia?.("(display-mode: standalone)").matches || navigator.standalone === true
    || document.referrer.startsWith("android-app://");
}

const NOMBRES = { android: "Android", iphone: "iPhone", pc: "Ordenador" };

// Botón que instala directamente si el navegador lo permite o abre los pasos.
export function BotonInstalar({ className = "", children, onClick }) {
  const [abierto, setAbierto] = useState(false);
  if (yaInstalada()) return null;
  return (
    <>
      <button className={className} onClick={() => { onClick?.(); setAbierto(true); }}>{children || "Instalar en tu móvil"}</button>
      {abierto && <Instalar onClose={() => setAbierto(false)} />}
    </>
  );
}

// Hoja con los pasos para instalar la app en cada tipo de móvil.
export function Instalar({ onClose }) {
  const [disp, setDisp] = useState(aparato);
  const [, refrescar] = useState(0);
  useEffect(() => { const f = () => refrescar(x => x + 1); oyentes.add(f); return () => oyentes.delete(f); }, []);
  const esEste = disp === aparato();
  // Lanza el aviso de instalación del navegador (Chrome/Edge) y lo da por usado.
  const instalar = async () => { const a = aviso; a.prompt(); await a.userChoice.catch(() => {}); aviso = null; refrescar(x => x + 1); };

  return (
    <Hoja title="Instalar La Liguilla" onClose={onClose}>
      <div className="inst-tabs" role="tablist">
        {Object.entries(NOMBRES).map(([k, l]) => (
          <button key={k} role="tab" aria-selected={disp === k} className={disp === k ? "on" : ""} onClick={() => setDisp(k)}>{l}</button>
        ))}
      </div>
      {yaInstalada() && esEste ? <p className="inst-ok">Ya la tienes instalada en este aparato.</p> : null}
      {disp === "android" && <PasosAndroid />}
      {disp === "iphone" && <PasosIphone />}
      {disp === "pc" && <PasosPc esEste={esEste} instalar={instalar} />}
    </Hoja>
  );
}

// Pasos en Android: descargar el APK e instalarlo.
function PasosAndroid() {
  return (
    <div className="inst">
      <a className="btn inst-grande" href={APK_URL} download>Descargar la app</a>
      <ol>
        <li>Pulsa <b>Descargar la app</b> y abre el archivo <b>la-liguilla.apk</b> cuando termine.</li>
        <li>Si el móvil pregunta, permite <b>instalar apps de esta fuente</b> (solo la primera vez).</li>
        <li>Pulsa <b>Instalar</b>. Te aparece el icono de La Liguilla con el resto de apps.</li>
      </ol>
      <p className="muted">Lo que cambiemos en el juego te llega solo, sin volver a instalar nada.</p>
      {BETA_URL ? (
        <p className="muted">¿Prefieres que te avise cuando haya versión nueva de la app? <a href={BETA_URL} target="_blank" rel="noreferrer">Apúntate aquí</a> con tu correo de Google.</p>
      ) : null}
    </div>
  );
}

// Pasos en iPhone: añadir a la pantalla de inicio desde Safari.
function PasosIphone() {
  return (
    <div className="inst">
      <ol>
        <li>Abre esta página en <b>Safari</b>.</li>
        <li>Pulsa el botón <b>Compartir</b> <span className="inst-ico" aria-hidden="true">⬆︎</span> de abajo.</li>
        <li>Elige <b>Añadir a pantalla de inicio</b> y luego <b>Añadir</b>.</li>
        <li>Abre La Liguilla desde el icono y activa los avisos en <b>Liga</b>.</li>
      </ol>
      <p className="muted">En iPhone los avisos solo funcionan si la abres desde el icono.</p>
    </div>
  );
}

// Pasos en ordenador: botón de instalar si el navegador lo ofrece y, si no, cómo hacerlo a mano.
function PasosPc({ esEste, instalar }) {
  return (
    <div className="inst">
      {aviso && esEste ? (
        <button className="btn inst-grande" onClick={instalar}>
          Instalar en este ordenador
        </button>
      ) : null}
      <ol>
        <li>Abre esta página en <b>Chrome</b> o <b>Edge</b>.</li>
        <li>Pulsa el icono de <b>Instalar</b> <span className="inst-ico" aria-hidden="true">⊕</span> a la derecha de la barra de direcciones.</li>
        <li>Se abre en su propia ventana y queda en el menú Inicio y en la barra de tareas.</li>
      </ol>
    </div>
  );
}
