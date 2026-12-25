// La liga tal y como estaba al empezar el primer partido: los onces se fijan con esa foto y no con lo que haya cuando pasa
// el árbitro (unos minutos después). Así los clausulazos pueden abrirse al empezar el partido sin tocar los onces ni los puntos.
import admin from "firebase-admin";
import { conBorradores, log } from "../base.mjs";

// Firestore deja leer el pasado hasta 1 h atrás; se deja margen para lo que tarda la lectura.
const MAX_ATRAS = 55 * 60e3;

const porId = q => Object.fromEntries(q.docs.map(d => [d.id, d.data()]));

// Lee equipos, fichajes y saldos como estaban en ese momento.
async function leerEn(db, momento) {
  const refs = ["juegoEquipos", "juegoFichajes", "juegoSaldos", "juegoBorradores"].map(c => db.collection(c));
  const [equipos, fichajes, saldos, borradores] = await db.raiz.runTransaction(t => Promise.all(refs.map(r => t.get(r))),
    { readOnly: true, readTime: admin.firestore.Timestamp.fromMillis(momento) });
  const preparados = Object.fromEntries(borradores.docs.map(d => [d.id, d.data().alineacion]));
  return { equipos: conBorradores(porId(equipos), preparados), fichajes: porId(fichajes), saldos: porId(saldos) };
}

// Junta la foto con lo de ahora: solo cuentan los miembros que siguen, y quien aún no tenía jugadores (recién llegado) va con los de ahora.
export function mezclarFoto(s, foto) {
  const conJugadores = new Set(Object.values(foto.fichajes).flatMap(f => [f.dueno, f.cesion?.a]).filter(Boolean));
  const deAntes = m => foto.equipos[m] && conJugadores.has(m);
  const equipos = Object.fromEntries(Object.entries(s.equipos).map(([m, e]) =>
    [m, deAntes(m) ? { ...foto.equipos[m], saldo: +foto.saldos[m]?.saldo || 0 } : e]));
  const nuevos = Object.entries(s.fichajes).filter(([id, f]) => !foto.fichajes[id] && !deAntes(f.dueno));
  return { ...s, equipos, fichajes: { ...foto.fichajes, ...Object.fromEntries(nuevos) } };
}

// Devuelve un jugador a su sitio en el once de quien lo tenía.
function reponer(al = {}, id, { puesto, capitan }) {
  if (!["titulares", "banquillo"].includes(puesto) || (al[puesto] || []).includes(id)) return al;
  return { ...al, [puesto]: [...(al[puesto] || []), id], capitan: capitan ? id : al.capitan ?? null };
}

// Respaldo si el árbitro llega más de 1 h tarde: deshace los clausulazos hechos desde el inicio con lo que apunta cada uno
// en su fichaje (alInicio: de quién era y qué puesto tenía).
export function deshacerClausulazos(s, momento) {
  const equipos = { ...s.equipos }, fichajes = { ...s.fichajes };
  for (const [id, f] of Object.entries(s.fichajes)) {
    const de = f.alInicio?.de;
    if (f.origen !== "clausulazo" || !(f.fecha >= momento) || !equipos[de]) continue;
    fichajes[id] = { ...f, dueno: de, cesion: null };
    equipos[de] = { ...equipos[de], alineacion: reponer(equipos[de].alineacion, id, f.alInicio) };
  }
  return { ...s, equipos, fichajes };
}

// El estado de la liga al empezar el partido (momento en ms).
export async function estadoAlInicio(db, s, momento, leer = leerEn) {
  if (Date.now() - momento < MAX_ATRAS) {
    try { return mezclarFoto(s, await leer(db, momento)); } catch (e) { console.warn("Foto del inicio de la jornada:", e.message); }
  }
  log("Onces con los clausulazos deshechos (sin foto del inicio)");
  return deshacerClausulazos(s, momento);
}
