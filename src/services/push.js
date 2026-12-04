// Avisos al móvil de La Liguilla. El token de cada móvil se guarda en usuarios/{uid}.tokens, así sirve
// para todas tus ligas; el árbitro (GitHub Actions) los envía a los miembros de cada liga.
import { deleteToken, getMessaging, getToken, isSupported } from "firebase/messaging";
import { arrayRemove, arrayUnion, doc, setDoc } from "firebase/firestore";
import { app, db } from "../config/firebase.js";
import { VAPID_KEY } from "../config/constants.js";
import { UserError } from "../lib/errors.js";

const KEY = "cantalAvisosToken";
const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent);
const isStandalone = () => window.matchMedia?.("(display-mode: standalone)").matches || navigator.standalone === true;

// "granted" | "denied" | "default" | "ios-install" | "unsupported"
export async function pushStatus() {
  if (isIos() && !isStandalone()) return "ios-install";
  if (!("Notification" in window) || !("serviceWorker" in navigator)) return "unsupported";
  if (!(await isSupported().catch(() => false))) return "unsupported";
  if (Notification.permission === "granted" && !localStorage.getItem(KEY)) return "default";
  return Notification.permission;
}

// Pide permiso de avisos y guarda el token de este móvil en tu usuario.
export async function enablePush(uid) {
  if (!uid) throw new UserError("Aún no se ha conectado, prueba en unos segundos");
  const perm = await Notification.requestPermission();
  if (perm !== "granted") throw new UserError("Avisos bloqueados: actívalos en los ajustes del navegador");
  const reg = await navigator.serviceWorker.register("./sw.js", { scope: "./" });
  await navigator.serviceWorker.ready;
  const token = await getToken(getMessaging(app), { vapidKey: VAPID_KEY, serviceWorkerRegistration: reg });
  if (!token) throw new UserError("El navegador no ha dado permiso para avisos");
  await setDoc(doc(db, "usuarios", uid), { tokens: arrayUnion(token), avisosDesde: Date.now() }, { merge: true });
  localStorage.setItem(KEY, token);
  reg.showNotification("Avisos activados", { body: "Te avisaremos de fichajes, clausulazos, ofertas y jornadas.", icon: "liguilla-v2-192.png", tag: "avisos-ok" });
}

// Quita el token de este móvil: deja de recibir avisos.
export async function disablePush(uid) {
  const token = localStorage.getItem(KEY);
  if (token && uid) await setDoc(doc(db, "usuarios", uid), { tokens: arrayRemove(token) }, { merge: true });
  await deleteToken(getMessaging(app)).catch(() => {});
  localStorage.removeItem(KEY);
}

// Aviso de prueba en este móvil, sin pasar por el servidor.
export async function probarAviso() {
  const reg = await navigator.serviceWorker.getRegistration("./");
  if (!reg) throw new UserError("Activa antes los avisos");
  await reg.showNotification("Prueba de La Liguilla", { body: "Así te llegarán los avisos.", icon: "liguilla-v2-192.png", tag: "prueba" });
}

// Avisos de una liga en este móvil: se guardan las ligas silenciadas, así las nuevas llegan activadas.
export async function avisosDeLiga(uid, codigo, activar) {
  if (!uid) throw new UserError("Aún no se ha conectado, prueba en unos segundos");
  await setDoc(doc(db, "usuarios", uid), { ligasSinAvisos: activar ? arrayRemove(codigo) : arrayUnion(codigo) }, { merge: true });
}
