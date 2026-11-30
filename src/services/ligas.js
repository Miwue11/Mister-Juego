// Crear una liga, unirse con su código, salir y arrancarla.
// ligas/{código}: { nombre, codigo, creada, creador, miembros: { nombre: { uids, color, admin, unido } } }
// usuarios/{uid}: { ligas: [códigos] } para que cada móvil recuerde sus ligas.
import { arrayRemove, arrayUnion, doc, getDoc, runTransaction, setDoc } from "firebase/firestore";
import { db } from "../config/firebase.js";
import { UserError } from "../lib/errors.js";
import { COLORES, MAX_MIEMBROS, limpiarNombre, nuevoCodigo } from "../../shared/reglas.js";

const usuario = uid => doc(db, "usuarios", uid);
export const normalizarCodigo = c => String(c || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);

export async function crearLiga(uid, nombreLiga, nombre) {
  const nl = String(nombreLiga || "").trim().slice(0, 30);
  const n = limpiarNombre(nombre);
  if (!nl) throw new UserError("Ponle nombre a la liga");
  if (!n) throw new UserError("Pon tu nombre");
  for (let intento = 0; intento < 5; intento++) {
    const codigo = nuevoCodigo();
    const ok = await runTransaction(db, async t => {
      const ref = doc(db, "ligas", codigo);
      if ((await t.get(ref)).exists()) return false;
      t.set(ref, { nombre: nl, codigo, creada: Date.now(), creador: n, admins: [n], uids: [uid], miembros: { [n]: { uids: [uid], color: COLORES[0], admin: true, unido: Date.now() } } });
      t.set(doc(db, "ligas", codigo, "juego", "config"), { estado: "espera", desde: Date.now() });
      t.set(usuario(uid), { ligas: arrayUnion(codigo) }, { merge: true });
      return true;
    });
    if (ok) return codigo;
  }
  throw new UserError("No se pudo crear el código. Inténtalo otra vez");
}

// Devuelve { codigo, nombre } al unirse. Si el nombre ya existe, solo se entra con «reclamar» (otro móvil tuyo).
export async function unirseLiga(uid, codigoRaw, nombre, reclamar = false) {
  const codigo = normalizarCodigo(codigoRaw);
  const n = limpiarNombre(nombre);
  if (codigo.length !== 6) throw new UserError("El código tiene 6 caracteres");
  if (!n) throw new UserError("Pon tu nombre");
  await runTransaction(db, async t => {
    const ref = doc(db, "ligas", codigo);
    const s = await t.get(ref);
    if (!s.exists()) throw new UserError("No hay ninguna liga con ese código");
    const miembros = s.data().miembros || {};
    const yaSoy = Object.entries(miembros).find(([, m]) => (m.uids || []).includes(uid));
    if (yaSoy && yaSoy[0] !== n) throw new UserError(`Ya estás en esta liga como ${yaSoy[0]}`);
    if (miembros[n] && !(miembros[n].uids || []).includes(uid)) {
      if (!reclamar) throw new UserError("YA_EXISTE");
      t.update(ref, { [`miembros.${n}.uids`]: arrayUnion(uid), uids: arrayUnion(uid) });
    } else if (!miembros[n]) {
      if (Object.keys(miembros).length >= MAX_MIEMBROS) throw new UserError(`La liga está llena (${MAX_MIEMBROS})`);
      const usados = new Set(Object.values(miembros).map(m => m.color));
      const color = COLORES.find(c => !usados.has(c)) || COLORES[Object.keys(miembros).length % COLORES.length];
      t.update(ref, { [`miembros.${n}`]: { uids: [uid], color, admin: false, unido: Date.now() }, uids: arrayUnion(uid) });
    }
    t.set(usuario(uid), { ligas: arrayUnion(codigo) }, { merge: true });
  });
  return { codigo, nombre: n };
}

export async function salirLiga(uid, codigo, nombre) {
  if (nombre) await setDoc(doc(db, "ligas", codigo), { miembros: { [nombre]: { uids: arrayRemove(uid) } }, uids: arrayRemove(uid) }, { merge: true });
  await setDoc(usuario(uid), { ligas: arrayRemove(codigo) }, { merge: true });
}

export async function infoLiga(codigoRaw) {
  const s = await getDoc(doc(db, "ligas", normalizarCodigo(codigoRaw)));
  return s.exists() ? s.data() : null;
}

export const arrancarLiga = (codigo, quien) => setDoc(doc(db, "ligas", codigo, "juego", "config"), { estado: "arrancar", arrancadaPor: quien, pedido: Date.now() }, { merge: true });
export const cerrarLiga = (codigo, quien) => setDoc(doc(db, "ligas", codigo, "juego", "config"), { estado: "espera", cerrada: Date.now(), cerradaPor: quien }, { merge: true });

// Enlace de invitación sin el código a la vista: ?i=<ficha aleatoria> que apunta a la liga.
// Se crea una vez por liga y se guarda en ella para reutilizarla.
const fichaAleatoria = () => {
  const a = new Uint8Array(18);
  crypto.getRandomValues(a);
  return Array.from(a, b => "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789"[b % 62]).join("");
};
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
