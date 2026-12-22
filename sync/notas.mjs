// Notas de cronistas (Marca, AS, Mundo Deportivo) y SofaScore por jugador, leídas de FutbolFantasy.
// Se guardan en notas/j{n}: { jugadores: { idMister: { marca, as, md, sofascore } } }.
// La lectura de la web, el emparejado y las fotos viven en notas/; aquí se decide cuándo leer cada partido.
import { notasPublicadas } from "../shared/reglas.js";
import { CALENDARIO, bajar, jugadoresDePartido, partidosDeJornada } from "./notas/futbolfantasy.mjs";
import { asDeMister, emparejar, partidoDeMister, sinCalificar } from "./notas/emparejar.mjs";
import { fotosDe, guardarFotos, jugadoresDeMister } from "./notas/fotos.mjs";
import { aplicarFuentes } from "./notas/fuentesMister.mjs";
import { aplicarMpr } from "./notas/mprFuente.mjs";

export { actualizarFotos } from "./notas/fotos.mjs";

// Versión del cálculo: si cambia, se vuelven a leer los partidos ya guardados de las jornadas que se revisan.
const VERSION = 7;
const CADA_PARTIDO = 20 * 6e4;   // relee cada partido acabado como mucho cada 20 min
const HASTA = 4 * 864e5;          // y deja de mirarlo a los 4 días
// Los cronistas corrigen sus notas horas después de publicarlas (p. ej. suman un gol que faltaba): un partido
// «completo» se sigue releyendo cada REVISION hasta REVISAR_HASTA, y solo cuenta como completo si lleva
// ESTABLE sin que cambie ninguna nota. Así los puntos no se cierran con notas viejas.
const REVISION = 2 * 36e5;
const REVISAR_HASTA = 36 * 36e5;
const ESTABLE = 60 * 6e4;
const log = (...a) => console.log("[notas]", ...a);

// Guardada con un cálculo anterior: se vuelven a leer todos sus partidos.
function reiniciarSiCambio(doc, now) {
  if (doc.version === VERSION) return;
  for (const p of Object.values(doc.partidos || {})) { p.completo = false; p.leido = 0; p.primera = now; }
  doc.jugadores = {};
  doc.version = VERSION;
}

// ¿Hay que volver a mirar el calendario (partidos nuevos o que han terminado)?
function tocaCalendario(doc, now) {
  const pendientes = Object.values(doc.partidos || {}).some(p => !p.terminado || !p.completo);
  return !doc.calendario || !Object.keys(doc.partidos || {}).length || (pendientes && now - doc.calendario > 30 * 6e4);
}

// ¿Toca leer ya este partido? (terminado y fuera del margen entre lecturas; los completos se revisan más espaciado,
// durante un tiempo). Cierra los que llevan demasiado.
export function tocaLeer(p, now) {
  if (!p.terminado) return false;
  if (p.primera && now - p.primera > HASTA) { p.completo = true; return false; }
  if (p.completo && (!p.primera || now - p.primera > REVISAR_HASTA)) return false;
  return !p.leido || now - p.leido >= (p.completo ? REVISION : CADA_PARTIDO);
}

// Completo = casi todas las notas puestas y ninguna ha cambiado en la última hora (sin cambio registrado, estable).
export const completoEstable = (llenas, p, now) => llenas && (!p.cambio || now - p.cambio >= ESTABLE);

// Completo cuando casi todos los que jugaron tienen las cuatro fuentes y de verdad (los cronistas publican horas después,
// y mientras FutbolFantasy rellena a su cronista con la nota de SofaScore, que no cuenta: ver sinCalificar).
// Los que solo traen ceros no cuentan: suplentes que no jugaron o notas aún sin publicar.
export function resumenCompleto(parejas, ev = {}) {
  const jugaron = Object.entries(parejas).filter(([, n]) => notasPublicadas(n));
  const llenos = jugaron.filter(([mid, n]) => {
    const v = sinCalificar(asDeMister(n, ev[mid]), ev[mid]);
    return !v.sc && ["marca", "as", "md", "sofascore"].every(k => v[k] != null);
  }).length;
  return { llenos, completo: jugaron.length > 0 && llenos / jugaron.length >= 0.9 };
}

// Guarda las notas de un partido ya emparejado. Las que están todas a 0 aún no se han publicado:
// no se guardan, y mientras tanto cuentan los puntos de Mister. Devuelve si cambió alguna nota respecto a lo guardado.
export function guardarParejas(doc, parejas, ev = {}) {
  let cambio = false;
  for (const [mid, notas] of Object.entries(parejas)) {
    const antes = JSON.stringify(doc.jugadores[mid] ?? null);
    if (notasPublicadas(notas)) doc.jugadores[mid] = sinCalificar(asDeMister(notas, ev[mid]), ev[mid]);
    else delete doc.jugadores[mid];
    if (JSON.stringify(doc.jugadores[mid] ?? null) !== antes) cambio = true;
  }
  return cambio;
}

// Lee un partido de FutbolFantasy y guarda sus notas en doc. Devuelve sus jugadores (para las fotos) o null.
async function leerPartido(doc, n, id, p, misterJug, now) {
  let ff;
  try { ff = jugadoresDePartido(await bajar(p.url)); } catch (e) { log(`partido ${id}: ${e.message}`); return null; }
  p.primera ||= now;
  p.leido = now;
  const conNota = ff.filter(f => Object.keys(f.notas).length);
  const mejor = partidoDeMister(conNota, misterJug);
  if (!mejor) { log(`partido ${id}: no encuentro su partido en Mister`); return ff; }
  const parejas = emparejar(conNota, mejor.jugadores);
  const ev = Object.fromEntries(mejor.jugadores.map(j => [j.id, j.ev]));
  if (guardarParejas(doc, parejas, ev)) p.cambio = now;
  const { llenos, completo: llenas } = resumenCompleto(parejas, ev);
  const completo = completoEstable(llenas, p, now);
  Object.assign(p, { mister: mejor.id, jugadores: Object.keys(parejas).length, completo });
  log(`J${n} partido ${id}: ${conNota.length} con nota, ${p.jugadores} emparejados, ${llenos} con las 4 fuentes, ${conNota.filter(f => f.notas.mixto != null).length} con mixto${completo ? " (completo)" : ""}`);
  return ff;
}

// ¿Están todas las notas de la jornada? Basta con una de las dos webs: FutbolFantasy con todos sus partidos completos, o Mister
// con las cuatro fuentes de todos los partidos desde hace 3 h (fuentes/j{n}.completa). Así un retraso de una no retrasa el cierre.
export function notasCompletas(doc, fu) {
  const partidos = Object.values(doc.partidos || {});
  return !!fu?.completa || (partidos.length > 0 && partidos.every(p => p.terminado && p.completo));
}

// Actualiza las notas de esas jornadas (solo los partidos que toca leer) y las fotos nuevas. Devuelve cuántos partidos leyó.
export async function actualizarNotas(db, numeros) {
  const now = Date.now();
  let calendario = null, leidos = 0;
  const fotosNuevas = {};
  for (const n of numeros) {
    const mj = (await db.doc("jornadas/" + n).get()).data();
    if (!mj?.partidos?.length) continue;
    const ref = db.doc("notas/j" + n);
    const doc = (await ref.get()).data() || { numero: n, partidos: {}, jugadores: {} };
    reiniciarSiCambio(doc, now);
    if (tocaCalendario(doc, now)) {
      // Si FutbolFantasy no responde se sigue con las notas de Mister.
      calendario ??= await bajar(CALENDARIO).catch(e => { log(`calendario: ${e.message}`); return ""; });
      if (calendario) {
        for (const p of partidosDeJornada(calendario, n)) doc.partidos[p.id] = { ...(doc.partidos[p.id] || {}), url: p.url, terminado: p.terminado };
        doc.calendario = now;
      }
    }
    const misterJug = jugadoresDeMister(mj);
    for (const [id, p] of Object.entries(doc.partidos)) {
      if (!tocaLeer(p, now)) continue;
      const ff = await leerPartido(doc, n, id, p, misterJug, now);
      if (!ff) continue;
      Object.assign(fotosNuevas, fotosDe(ff, misterJug));
      leidos++;
      await new Promise(r => setTimeout(r, 800));
    }
    // Las notas de Mister por fuente (4 ligas de prueba) mandan sobre las de FutbolFantasy.
    const fu = (await db.doc("fuentes/j" + n).get()).data();
    if (fu) log(`J${n}: ${aplicarFuentes(doc, fu, misterJug)} jugadores con las notas de Mister por fuente`);
    // Los puntos del MPR (método experimental) entran como una fuente más; solo cuentan en las ligas que la pongan en su fórmula.
    const mpr = (await db.doc("mpr/c" + n).get()).data();
    if (mpr) log(`J${n}: ${aplicarMpr(doc, mpr, misterJug)} jugadores con puntos MPR`);
    doc.completa = notasCompletas(doc, fu);
    doc.actualizado = now;
    await ref.set(doc);
  }
  await guardarFotos(db, fotosNuevas);
  return leidos;
}
