// Crear una liga, unirse con su código, salir y arrancarla.
// ligas/{código}: { nombre, codigo, creada, creador, miembros: { nombre: { uids, color, admin, unido, pin } } }
// ligas/{código}/claves/{nombre}: el PIN (solo su huella; nadie lo lee). Usuario = tu nombre, contraseña = tu PIN.
// usuarios/{uid}: { ligas: [códigos] } para que cada móvil recuerde sus ligas.
import { arrayRemove, arrayUnion, deleteField, doc, getDoc, runTransaction, serverTimestamp, setDoc, updateDoc, writeBatch } from "firebase/firestore";
import { db } from "../config/firebase.js";
import { UserError } from "../lib/errors.js";
import { empezarEspera, finEspera } from "./esperaPin.js";
import { COLORES, MAX_MIEMBROS, limpiarNombre, nombreEnLiga, nuevoCodigo } from "../../shared/reglas.js";

const usuario = uid => doc(db, "usuarios", uid);
// Código de liga en mayúsculas y sin espacios ni símbolos (6 caracteres).
export const normalizarCodigo = c => String(c || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);

// ---------- PIN ----------
const hex = buf => Array.from(new Uint8Array(buf), b => b.toString(16).padStart(2, "0")).join("");
const sha = async t => hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)));
const prueba = (codigo, nombre, pin) => sha(`liguilla|${codigo}|${nombre}|${pin}`);
const huella = async (codigo, nombre, pin) => sha(await prueba(codigo, nombre, pin));
// Un PIN vale si tiene de 6 a 30 caracteres sin espacios (más corto se adivinaría con tiempo; los PIN ya creados siguen valiendo).
export const PIN_MIN = 6;
export const pinValido = p => new RegExp(`^\\S{${PIN_MIN},30}$`).test(String(p || ""));
// Para entrar con un PIN que ya existe valen también los antiguos de 4 (solo entrar: al crear o cambiar se pide el mínimo nuevo).
export const PIN_MIN_ENTRADA = 4;
export const pinValidoEntrada = p => new RegExp(`^\\S{${PIN_MIN_ENTRADA},30}$`).test(String(p || ""));
function exigirPinEntrada(pin) { if (!pinValidoEntrada(pin)) throw new UserError(`El PIN tiene al menos ${PIN_MIN_ENTRADA} caracteres, sin espacios`); }
// Lanza un error claro si el PIN no vale.
function exigirPin(pin) { if (!pinValido(pin)) throw new UserError(`El PIN tiene que tener al menos ${PIN_MIN} caracteres, sin espacios`); }
const claveRef = (codigo, n) => doc(db, "ligas", codigo, "claves", n);
// Código con el que se hacen las huellas de PIN de la liga: si le han cambiado el código, sigue siendo el primero (salPin).
const salDe = async codigo => (await getDoc(doc(db, "ligas", codigo))).data()?.salPin || codigo;
const espera = ms => new Promise(r => setTimeout(r, ms));
const denegado = e => /permission|insufficient/i.test(String(e?.code || e?.message || ""));

// Crea una liga con un código nuevo y te pone como admin (con tu PIN).
export async function crearLiga(uid, nombreLiga, nombre, pin) {
  const nl = String(nombreLiga || "").trim().slice(0, 30);
  const n = limpiarNombre(nombre);
  if (!nl) throw new UserError("Ponle nombre a la liga");
  if (!n) throw new UserError("Pon tu nombre");
  exigirPin(pin);
  for (let intento = 0; intento < 5; intento++) {
    const codigo = nuevoCodigo();
    const h = await huella(codigo, n, pin);
    const ok = await runTransaction(db, async t => {
      const ref = doc(db, "ligas", codigo);
      if ((await t.get(ref)).exists()) return false;
      t.set(ref, { nombre: nl, codigo, creada: Date.now(), creador: n, admins: [n], uids: [uid], miembros: { [n]: { uids: [uid], color: COLORES[0], admin: true, unido: Date.now(), pin: true } } });
      t.set(claveRef(codigo, n), { h, creada: serverTimestamp() });
      t.set(doc(db, "ligas", codigo, "juego", "config"), { estado: "espera", desde: Date.now() });
      t.set(usuario(uid), { ligas: arrayUnion(codigo) }, { merge: true });
      return true;
    });
    if (ok) return codigo;
  }
  throw new UserError("No se pudo crear el código. Inténtalo otra vez");
}

// Entrar en una liga con tu nombre y tu PIN. Nombre nuevo: el PIN se crea ahora.
// Nombre que ya existe: es entrar desde otro móvil y hace falta su PIN.
export async function unirseLiga(uid, codigoRaw, nombre, pin) {
  const codigo = normalizarCodigo(codigoRaw);
  const escrito = limpiarNombre(nombre);
  if (codigo.length !== 6) throw new UserError("El código tiene 6 caracteres");
  if (!escrito) throw new UserError("Pon tu nombre");
  exigirPinEntrada(pin);
  const ref = doc(db, "ligas", codigo);
  const s = await getDoc(ref);
  if (!s.exists()) throw new UserError("No hay ninguna liga con ese código");
  const miembros = s.data().miembros || {};
  const n = nombreEnLiga(miembros, escrito) || escrito;
  const yaSoy = Object.entries(miembros).find(([, m]) => (m.uids || []).includes(uid));
  if (yaSoy && yaSoy[0] !== n) throw new UserError(`Ya estás en esta liga como ${yaSoy[0]}`);
  const m = miembros[n];
  const sal = s.data().salPin || codigo;
  if (yaSoy) await setDoc(usuario(uid), { ligas: arrayUnion(codigo) }, { merge: true });
  else if (!m) { exigirPin(pin); await entrarNuevo(ref, uid, codigo, n, pin, sal); }
  else if (!(m.uids || []).length && !m.pin && m.reinicio) { exigirPin(pin); await volverTrasReinicio(ref, uid, codigo, n, pin, sal); }
  else if (!(m.uids || []).length && !m.pin) throw new UserError(`${n} no tiene móvil ni PIN. Que el admin le reinicie y te dé el PIN provisional.`);
  else if (!m.pin) throw new UserError(`${n} todavía no tiene PIN. Que entre en la app desde su móvil y lo ponga (o que el admin le reinicie).`);
  else await entrarDesdeOtroMovil(ref, uid, codigo, n, pin, sal);
  return { codigo, nombre: n };
}

// Color libre para un miembro nuevo (o, si están todos cogidos, el que toque por turno).
function colorLibre(miembros) {
  const usados = new Set(Object.values(miembros).map(x => x.color));
  return COLORES.find(c => !usados.has(c)) || COLORES[Object.keys(miembros).length % COLORES.length];
}

// Nuevo en la liga: se apunta con su color y su PIN, si el nombre sigue libre y cabe.
async function entrarNuevo(ref, uid, codigo, n, pin, sal) {
  const h = await huella(sal, n, pin);
  await runTransaction(db, async t => {
    const actual = (await t.get(ref)).data()?.miembros || {};
    if (nombreEnLiga(actual, n)) throw new UserError("Alguien acaba de coger ese nombre. Prueba otra vez");
    if (Object.keys(actual).length >= MAX_MIEMBROS) throw new UserError(`La liga está llena (${MAX_MIEMBROS})`);
    t.update(ref, { [`miembros.${n}`]: { uids: [uid], color: colorLibre(actual), admin: false, unido: Date.now(), pin: true }, uids: arrayUnion(uid), acceso: n });
    t.set(claveRef(codigo, n), { h, creada: serverTimestamp() });
    t.set(usuario(uid), { ligas: arrayUnion(codigo) }, { merge: true });
  });
}

// Ficha reiniciada por el admin: vuelves con el PIN provisional que te dio (después lo cambias en tu perfil).
// Las reglas comparan su huella con la que dejó el admin en la ficha: sin ese PIN nadie puede quedársela.
async function volverTrasReinicio(ref, uid, codigo, n, pin, sal) {
  const b = writeBatch(db);
  b.update(ref, { [`miembros.${n}.uids`]: [uid], [`miembros.${n}.pin`]: true, [`miembros.${n}.reinicio`]: deleteField(), uids: arrayUnion(uid), acceso: n });
  b.set(claveRef(codigo, n), { h: await huella(sal, n, pin), creada: serverTimestamp() });
  b.set(usuario(uid), { ligas: arrayUnion(codigo) }, { merge: true });
  try { await b.commit(); }
  catch (e) {
    if (!denegado(e)) throw e;
    throw new UserError("PIN incorrecto");
  }
}

// Entrar desde otro móvil: primero se deja la prueba del PIN y luego se entra (las reglas la comprueban).
async function entrarDesdeOtroMovil(ref, uid, codigo, n, pin, sal) {
  try {
    await setDoc(doc(db, "ligas", codigo, "intentos", n), { uid, prueba: await prueba(sal, n, pin), ts: serverTimestamp() });
  } catch (e) {
    if (!denegado(e)) throw e;
    // Lo bloqueó otro intento del que este móvil no sabe la hora: se cuenta la espera entera.
    if (finEspera(codigo, n) <= Date.now()) empezarEspera(codigo, n);
    throw new UserError("Demasiado seguido. Espera a que termine la cuenta atrás");
  }
  empezarEspera(codigo, n);
  const b = writeBatch(db);
  b.update(ref, { [`miembros.${n}.uids`]: arrayUnion(uid), uids: arrayUnion(uid), acceso: n });
  b.set(usuario(uid), { ligas: arrayUnion(codigo) }, { merge: true });
  try { await b.commit(); }
  catch (e) {
    if (!denegado(e)) throw e;
    await espera(300);
    throw new UserError("PIN incorrecto");
  }
}

// Poner o cambiar tu PIN (estando ya dentro desde este móvil).
export async function ponerPin(codigo, nombre, pin) {
  exigirPin(pin);
  const b = writeBatch(db);
  b.set(claveRef(codigo, nombre), { h: await huella(await salDe(codigo), nombre, pin), creada: serverTimestamp() });
  b.update(doc(db, "ligas", codigo), { [`miembros.${nombre}.pin`]: true, acceso: nombre });
  await b.commit();
}

// PIN provisional de 10 caracteres (del alfabeto de los códigos de liga) para quien vuelve tras un reinicio.
const pinProvisional = () => nuevoCodigo() + nuevoCodigo().slice(0, 4);

// El admin reinicia a otro jugador que ha olvidado su PIN: le saca de sus móviles y le deja un PIN provisional
// (solo se guarda su huella). Devuelve el PIN para que el admin se lo diga; sin él nadie puede quedarse la ficha.
export async function reiniciarJugador(codigo, admin, nombre, uidsDeEl) {
  const provisional = pinProvisional();
  await updateDoc(doc(db, "ligas", codigo), {
    [`miembros.${nombre}.uids`]: [], [`miembros.${nombre}.pin`]: false, [`miembros.${nombre}.reinicio`]: await huella(await salDe(codigo), nombre, provisional),
    uids: arrayRemove(...(uidsDeEl || [])), acceso: nombre, resetPor: admin
  });
  return provisional;
}

// Sale de una liga en este móvil (tu nombre sigue en la liga).
export async function salirLiga(uid, codigo, nombre) {
  if (nombre) await setDoc(doc(db, "ligas", codigo), { miembros: { [nombre]: { uids: arrayRemove(uid) } }, uids: arrayRemove(uid), acceso: nombre }, { merge: true });
  await setDoc(usuario(uid), { ligas: arrayRemove(codigo) }, { merge: true });
}

// Si a la liga le han cambiado el código, el nuevo (solo lo tienen apuntado los móviles que ya estaban dentro); si no, null.
export async function codigoTrasladado(uid, codigo) {
  return (await getDoc(usuario(uid))).data()?.traslados?.[codigo] || null;
}

// Nombre y miembros de una liga a partir de su código (para unirse).
export async function infoLiga(codigoRaw) {
  const s = await getDoc(doc(db, "ligas", normalizarCodigo(codigoRaw)));
  return s.exists() ? s.data() : null;
}

// El admin pulsa Jugar: el árbitro vacía lo anterior y abre el mercado.
export const arrancarLiga = (codigo, quien) => setDoc(doc(db, "ligas", codigo, "juego", "config"), { estado: "arrancar", arrancadaPor: quien, pedido: Date.now() }, { merge: true });
// Abandonar la liga: el árbitro devuelve tus jugadores al mercado, borra lo tuyo y te saca de la liga.
export const abandonarLiga = (codigo, nombre) => setDoc(doc(db, "ligas", codigo, "juegoBajas", nombre), { ts: Date.now() });
// El árbitro ve estado "borrar" y borra la liga entera (no se puede deshacer).
export const borrarLiga = (codigo, quien) => setDoc(doc(db, "ligas", codigo, "juego", "config"), { estado: "borrar", borrar: Date.now(), borradaPor: quien }, { merge: true });
// El admin cierra la liga: vuelve a la sala de espera.
export const cerrarLiga = (codigo, quien) => setDoc(doc(db, "ligas", codigo, "juego", "config"), { estado: "espera", cerrada: Date.now(), cerradaPor: quien }, { merge: true });

// Enlace de invitación sin el código a la vista: ?i=<ficha aleatoria> que apunta a la liga.
// Se crea una vez por liga y se guarda en ella para reutilizarla.
const fichaAleatoria = () => {
  const a = new Uint8Array(18);
  crypto.getRandomValues(a);
  return Array.from(a, b => "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789"[b % 62]).join("");
};
// Enlace de invitación de la liga (se crea la primera vez que se pide).
export async function enlaceInvitacion(codigo, liga) {
  let tok = liga?.invitacion;
  if (!tok) {
    tok = fichaAleatoria();
    await setDoc(doc(db, "invitaciones", tok), { codigo, creada: Date.now() });
    await setDoc(doc(db, "ligas", codigo), { invitacion: tok }, { merge: true });
  }
  return `${window.location.origin}${window.location.pathname}?i=${tok}`;
}

// Lee la invitación del enlace (?i=…) y devuelve el código de la liga, o null.
export async function codigoDeInvitacion(tok) {
  if (!tok || !/^[A-Za-z0-9]{16,40}$/.test(tok)) return null;
  const s = await getDoc(doc(db, "invitaciones", tok));
  return s.exists() ? s.data().codigo : null;
}
