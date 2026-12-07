// Notas de cronistas (Marca, AS, Mundo Deportivo) y SofaScore por jugador, leídas de FutbolFantasy.
// Solo lectura de páginas públicas. Se guardan en notas/j{n}: { jugadores: { idMister: { marca, as, md, sofascore } } }.
// FutbolFantasy ya da cada fuente convertida a puntos fantasy (incluye goles, tarjetas…):
//   marca → «Fantasy Marca Cronistas», as → «Biwenger Picas» (ajustado con «Mister Mixto», ver asDeMister), md → «Mister Cronistas MD», sofascore → «Mister Sofascore».
import { notasPublicadas } from "../shared/reglas.js";
const BASE = "https://www.futbolfantasy.com";
const CALENDARIO = BASE + "/laliga/calendario";
const JUEGO = { marca: "cronistas-marca", as: "modo-picas", md: "mister-cronistas-md", sofascore: "mister-sofascore", mixto: "mister-mixto" };
// Versión del cálculo: si cambia, se vuelven a leer los partidos ya guardados de las jornadas que se revisan.
const VERSION = 3;
const HEADERS = {
  "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36",
  "Accept-Language": "es-ES,es;q=0.9"
};
const CADA_PARTIDO = 20 * 6e4;   // relee cada partido acabado como mucho cada 20 min
const HASTA = 4 * 864e5;          // y deja de mirarlo a los 4 días
const log = (...a) => console.log("[notas]", ...a);

const decode = s => String(s || "").replace(/&#0?39;/g, "'").replace(/&amp;/g, "&").replace(/&quot;/g, '"').trim();
export const norm = s => decode(s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();

async function bajar(url) {
  const r = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error(`${url} → HTTP ${r.status}`);
  return r.text();
}

// Partidos de una jornada en el calendario: [{ url, id, terminado }]
export function partidosDeJornada(html, n) {
  const ini = html.indexOf(`<h3 class="title col-12">Jornada ${n}</h3>`);
  if (ini < 0) return [];
  const fin = html.indexOf(`<h3 class="title col-12">Jornada ${n + 1}</h3>`, ini);
  const trozo = html.slice(ini, fin > 0 ? fin : undefined);
  return [...trozo.matchAll(/<a href="(https:\/\/www\.futbolfantasy\.com\/partidos\/(\d+)-[^"]+)" class="partido([^"]*)"/g)]
    .map(m => ({ url: m[1], id: m[2], terminado: /terminado/.test(m[3]) }));
}

// Jugadores de la página de un partido: [{ slug, nombre, corto, notas: { marca, as, md, sofascore } }]
export function jugadoresDePartido(html) {
  const out = new Map();
  const SEP = '<a class="juggador ';
  const trozos = html.split(SEP);
  let pos = trozos[0].length;
  for (const t of trozos.slice(1)) {
    const inicio = pos;
    pos += SEP.length + t.length;
    const slug = (t.match(/href="https:\/\/www\.futbolfantasy\.com\/jugadores\/([^/"]+)/) || [])[1];
    if (!slug) continue;
    const corto = decode((t.match(/<span class="truncate-name[^"]*">([^<]+)<\/span>/) || [])[1]);
    // El nombre completo va en el alt de la foto, justo antes.
    const antes = html.slice(Math.max(0, inicio - 4000), inicio);
    const alts = [...antes.matchAll(/<img alt="([^"]+)"/g)];
    const nombre = decode(alts.length ? alts[alts.length - 1][1] : corto);
    // Foto de FutbolFantasy (la de esta temporada, con la camiseta actual): data-src de la foto justo antes.
    const fotos = [...antes.matchAll(/data-src="(https:\/\/media\.futbolfantasy\.com\/[^"]+\/jugadores\/ficha\/\d+\.(?:png|jpg|webp))"/g)];
    const foto = fotos.length ? fotos[fotos.length - 1][1] : null;
    const bloque = t;
    const notas = {};
    for (const [k, juego] of Object.entries(JUEGO)) {
      const m = bloque.match(new RegExp(`data-juego="${juego}" class="racha-box[^"]*">\\s*([^<]*?)\\s*</span>`));
      const v = m ? parseFloat(String(m[1]).replace(",", ".")) : NaN;
      if (Number.isFinite(v)) notas[k] = v;
    }
    const prev = out.get(slug);
    if (!prev || Object.keys(notas).length > Object.keys(prev.notas).length) out.set(slug, { slug, nombre, corto, notas, foto: foto || prev?.foto || null });
    else if (foto && !prev.foto) prev.foto = foto;
  }
  return [...out.values()];
}

// Empareja los jugadores de FutbolFantasy con los de Mister del mismo partido (por nombre).
const tokens = s => new Set(norm(s).split(" ").filter(w => w.length > 1));
function parecido(a, b) {
  const A = tokens(a), B = tokens(b);
  if (!A.size || !B.size) return 0;
  let c = 0;
  for (const w of A) if (B.has(w)) c++;
  return c / Math.min(A.size, B.size);
}
function emparejar(ff, mister, valor = f => f.notas) {
  const out = {};
  const usados = new Set();
  const cand = ff.map(f => {
    const opciones = mister.map(m => {
      const nm = norm(m.nombre);
      const exacto = nm === norm(f.nombre) || nm === norm(f.corto) || nm === norm(f.slug.replace(/-/g, " "));
      const s = exacto ? 2 : Math.max(parecido(m.nombre, f.nombre), parecido(m.nombre, f.corto), parecido(m.nombre, f.slug.replace(/-/g, " ")));
      return { m, s };
    }).filter(o => o.s >= 0.5).sort((a, b) => b.s - a.s);
    return { f, opciones };
  }).sort((a, b) => (b.opciones[0]?.s || 0) - (a.opciones[0]?.s || 0));
  for (const { f, opciones } of cand) {
    const libre = opciones.filter(o => !usados.has(o.m.id));
    if (!libre.length) continue;
    // Si hay empate entre dos de Mister con la misma puntuación, mejor no adivinar.
    if (libre.length > 1 && libre[0].s === libre[1].s && libre[0].s < 2) continue;
    usados.add(libre[0].m.id);
    out[libre[0].m.id] = valor(f);
  }
  return out;
}

// Fotos: emparejar a todos los convocados (tengan nota o no) y guardar { idMister: url } en fotos/actual.
function fotosDe(ff, misterJug) {
  let mejor = null, max = 0;
  for (const m of misterJug) {
    const c = ff.filter(f => m.jugadores.some(j => parecido(j.nombre, f.nombre) >= 0.5 || parecido(j.nombre, f.corto) >= 0.5)).length;
    if (c > max) { max = c; mejor = m; }
  }
  if (!mejor || max < 5) return {};
  return emparejar(ff.filter(f => f.foto), mejor.jugadores, f => f.foto);
}
async function guardarFotos(db, nuevas) {
  if (!Object.keys(nuevas).length) return 0;
  const ref = db.doc("fotos/actual");
  const prev = (await ref.get()).data()?.jugadores || {};
  await ref.set({ jugadores: { ...prev, ...nuevas }, actualizado: Date.now() });
  return Object.keys(nuevas).length;
}

// Solo fotos, para jornadas ya pasadas (rellenar de una vez). Devuelve cuántas fotos ha guardado.
export async function actualizarFotos(db, numeros) {
  const calendario = await bajar(CALENDARIO);
  const nuevas = {};
  for (const n of numeros) {
    const mj = (await db.doc("jornadas/" + n).get()).data();
    if (!mj?.partidos?.length) continue;
    log(`J${n}: ${Object.keys(doc.partidos || {}).length} partidos, ${Object.values(doc.partidos || {}).filter(p => p.terminado).length} terminados, ${Object.values(doc.partidos || {}).filter(p => p.completo).length} completos, versión ${doc.version}`);
    const misterJug = mj.partidos.map(m => ({ id: m.id, jugadores: Object.values(m.jugadores || {}).flat().map(j => ({ id: String(j.id), nombre: j.nombre || "" })) }));
    for (const p of partidosDeJornada(calendario, n).filter(p => p.terminado)) {
      try { Object.assign(nuevas, fotosDe(jugadoresDePartido(await bajar(p.url)), misterJug)); } catch (e) { log(`fotos ${p.id}: ${e.message}`); }
      await new Promise(r => setTimeout(r, 600));
    }
    log(`J${n}: ${Object.keys(nuevas).length} fotos acumuladas`);
  }
  return guardarFotos(db, nuevas);
}

// Actualiza notas/j{n} para las jornadas pedidas. Devuelve cuántos partidos ha leído.
// AS como lo puntúa Mister. FutbolFantasy no da «Mister AS», pero sí «Mister Mixto» (media de AS y SofaScore),
// así que AS de Mister = 2 × mixto − sofascore (±1 por el redondeo del mixto). Biwenger Picas suele coincidir y
// no tiene ese redondeo: se usa si cuadra con esa cuenta; si no (Biwenger no contó un gol, por ejemplo), la cuenta.
export function asDeMister(notas) {
  const { as: picas, mixto, sofascore } = notas;
  const { mixto: _, ...resto } = notas;
  if (!Number.isFinite(mixto) || !Number.isFinite(sofascore)) return resto;
  const deMixto = 2 * mixto - sofascore;
  return { ...resto, as: Number.isFinite(picas) && Math.abs(picas - deMixto) <= 1 ? picas : deMixto };
}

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

// ¿Toca leer ya este partido? (terminado, no completo y fuera del margen entre lecturas). Cierra los que llevan demasiado.
function tocaLeer(p, now) {
  if (!p.terminado || p.completo) return false;
  if (p.primera && now - p.primera > HASTA) { p.completo = true; return false; }
  return !p.leido || now - p.leido >= CADA_PARTIDO;
}

// El partido de Mister que más nombres comparte con el de FutbolFantasy (al menos 5), o null.
function partidoDeMister(conNota, misterJug) {
  let mejor = null, max = 0;
  for (const m of misterJug) {
    const c = conNota.filter(f => m.jugadores.some(j => parecido(j.nombre, f.nombre) >= 0.5 || parecido(j.nombre, f.corto) >= 0.5)).length;
    if (c > max) { max = c; mejor = m; }
  }
  return max >= 5 ? mejor : null;
}

// Completo cuando casi todos los que jugaron tienen las cuatro fuentes (los cronistas publican horas después).
// Los que solo traen ceros no cuentan: suplentes que no jugaron o notas aún sin publicar.
function resumenCompleto(conNota) {
  const jugaron = conNota.filter(f => notasPublicadas(f.notas));
  const llenos = jugaron.filter(f => ["marca", "as", "md", "sofascore"].every(k => f.notas[k] != null)).length;
  return { llenos, completo: jugaron.length > 0 && llenos / jugaron.length >= 0.9 };
}

// Guarda las notas de un partido ya emparejado. Las que están todas a 0 aún no se han publicado:
// no se guardan, y mientras tanto cuentan los puntos de Mister.
function guardarParejas(doc, parejas) {
  for (const [mid, notas] of Object.entries(parejas)) {
    if (notasPublicadas(notas)) doc.jugadores[mid] = asDeMister(notas);
    else delete doc.jugadores[mid];
  }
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
  guardarParejas(doc, parejas);
  const { llenos, completo } = resumenCompleto(conNota);
  Object.assign(p, { mister: mejor.id, jugadores: Object.keys(parejas).length, completo });
  log(`J${n} partido ${id}: ${conNota.length} con nota, ${p.jugadores} emparejados, ${llenos} con las 4 fuentes, ${conNota.filter(f => f.notas.mixto != null).length} con mixto${completo ? " (completo)" : ""}`);
  return ff;
}

// Jugadores de cada partido de Mister de la jornada: [{ id, jugadores: [{ id, nombre }] }]
const jugadoresDeMister = mj => mj.partidos.map(m => ({ id: m.id, jugadores: Object.values(m.jugadores || {}).flat().map(j => ({ id: String(j.id), nombre: j.nombre || "" })) }));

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
      calendario ||= await bajar(CALENDARIO);
      for (const p of partidosDeJornada(calendario, n)) doc.partidos[p.id] = { ...(doc.partidos[p.id] || {}), url: p.url, terminado: p.terminado };
      doc.calendario = now;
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
    const todos = Object.values(doc.partidos);
    doc.completa = todos.length > 0 && todos.every(p => p.terminado && p.completo);
    doc.actualizado = now;
    await ref.set(doc);
  }
  await guardarFotos(db, fotosNuevas);
  return leidos;
}
