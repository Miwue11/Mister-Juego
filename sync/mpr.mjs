// MPR (Mister Performance Rating) completo: método de cálculo independiente y experimental.
// Lee de ESPN los partidos de la jornada actual de Mister, calcula la nota (creación, defensa y decisivas; sync/mpr/) y la guarda en mpr/c{n}.
// No lee ni escribe notas/, ni toca puntos, mezclas o ligas: la app solo la enseña aparte. Si ESPN falla, no pasa nada más.
import { initDb } from "./lib/firebase.mjs";
import { jugadoresDeMister } from "./notas/fotos.mjs";
import { cargarConfig } from "./mpr/config/cargar.mjs";
import { notasCompletas } from "./mpr/completo/index.mjs";
import { entradasDePartido } from "./mpr/proveedores/espn/entradas.mjs";
import { partidosDelDia, resumenDePartido } from "./mpr/integracion/espn.mjs";
import { fechasDeJornada, tocaLeer } from "./mpr/integracion/ventana.mjs";
import { emparejarJugadores, partidoMisterDe } from "./mpr/integracion/pareja.mjs";
import { fusionar } from "./mpr/integracion/registro.mjs";
import { puntosFantasyMpr } from "./mpr/integracion/puntosFantasy.mjs";
import { registroCompleto } from "./mpr/integracion/registroCompleto.mjs";

// Si una nota disponible ya guardada cambia, queda «corregido» (con la anterior), igual que en el bloque defensivo.
const corregida = (previo, nuevo) => !previo || previo.estado === "pendiente" || nuevo.estado !== "disponible" || previo.nota === nuevo.nota
  ? nuevo : { ...nuevo, estado: "corregido", notaAnterior: previo.nota };

const log = (...a) => console.log("[mpr]", ...a);

// Nota MPR y puntos fantasy de un jugador a partir de su entrada de ESPN y su ficha de Mister.
function registroDeJugador(entrada, ficha, cfg) {
  const perfil = entrada.perfil ?? cfg.completo.perfilPorPosicionMister[ficha?.pos] ?? null;
  const nota = notasCompletas([{ ...entrada, perfil }], cfg)[0];
  const pts = puntosFantasyMpr({ nota: nota.nota, minutos: nota.minutos, eventos: ficha?.eventos, pos: ficha?.pos, asistencias: entrada.estadisticas.asistencias, penaltisFallados: entrada.creacion?.penaltisFallados, propias: entrada.estadisticas.propias }, cfg.puntos);
  return { ...registroCompleto({ ...nota, perfilAproximado: !entrada.perfil }), pts };
}

// Lee un partido de ESPN y devuelve { nuevos: { idMister: registro }, resumen } o null si no se puede emparejar.
async function leerPartido(evento, misterJug, jugMister, cfg) {
  const summary = await resumenDePartido(evento.id);
  const entradas = entradasDePartido(summary, { partidoTerminado: evento.estado === "post", xg: cfg.xg, umbrales: cfg.completo.umbrales });
  const partido = partidoMisterDe([...new Set(entradas.map(e => e.jugador))], misterJug);
  if (!partido) { log(`partido ${evento.id}: no encuentro su partido en Mister`); return null; }
  const { porId: entradasPorId, sinPareja } = emparejarJugadores(Object.fromEntries(entradas.map(e => [e.jugador, e])), partido);
  const porId = Object.fromEntries(Object.entries(entradasPorId).map(([id, entrada]) => [id, registroDeJugador(entrada, jugMister[id], cfg)]));
  return { nuevos: porId, resumen: { mister: partido.id, estado: evento.estado, emparejados: Object.keys(porId).length, sinPareja } };
}

// Código gRPC 8 = RESOURCE_EXHAUSTED: la cuota diaria gratuita de Firestore está agotada.
const sinCuota = err => err?.code === 8 || /quota exceeded/i.test(err?.message || "");

// La jornada a calcular: la pedida a mano (MPR_JORNADA) o la actual de Mister.
const jornadaACalcular = async db => +process.env.MPR_JORNADA || (await db.doc("jornada/actual").get()).data()?.numero;

// Partidos de ESPN de esa jornada que toca leer (MPR_SIN_VENTANA=1 salta el filtro de tiempo: para probar a mano).
async function partidosPendientes(mj, ahora) {
  const sinVentana = process.env.MPR_SIN_VENTANA === "1";
  const eventos = (await Promise.all(fechasDeJornada(mj.partidos, ahora).map(partidosDelDia))).flat();
  return eventos.filter(e => sinVentana ? e.estado !== "pre" : tocaLeer(e, ahora));
}

// Id de Mister -> posición y eventos, para calcular los puntos.
const jugadoresPorId = mj => Object.fromEntries(mj.partidos.flatMap(m => Object.values(m.jugadores || {}).flat()).map(j => [String(j.id), { pos: j.pos, eventos: j.eventos }]));

// Lee los partidos pendientes y los vuelca en `doc`. Devuelve true si algo cambió.
async function leerPartidos(pendientes, doc, n, misterJug, jugMister, cfg) {
  let cambio = false;
  for (const e of pendientes) {
    try {
      const r = await leerPartido(e, misterJug, jugMister, cfg);
      if (!r) continue;
      const f = fusionar(doc.jugadores, r.nuevos, corregida);
      doc.jugadores = f.jugadores;
      cambio ||= f.cambio || JSON.stringify(doc.partidos[e.id]) !== JSON.stringify(r.resumen);
      doc.partidos[e.id] = r.resumen;
      log(`J${n} partido ${e.id}: ${r.resumen.emparejados} emparejados, ${r.resumen.sinPareja} sin pareja (${e.estado})`);
    } catch (err) { log(`partido ${e.id}: ${err.message}`); }
  }
  return cambio;
}

async function main() {
  const db = initDb(), cfg = cargarConfig(), ahora = Date.now();
  const n = await jornadaACalcular(db);
  const mj = n ? (await db.doc("jornadas/" + n).get()).data() : null;
  if (!mj?.partidos?.length) return log("sin jornada actual");
  const pendientes = await partidosPendientes(mj, ahora);
  if (!pendientes.length) return log(`J${n}: ningún partido en juego ni reciente`);
  const ref = db.doc("mpr/c" + n);
  const doc = (await ref.get()).data() || { numero: n, partidos: {}, jugadores: {} };
  const cambio = await leerPartidos(pendientes, doc, n, jugadoresDeMister(mj), jugadoresPorId(mj), cfg);
  if (!cambio) return log("sin cambios");
  await ref.set({ ...doc, version: cfg.completo.version, actualizado: ahora });
  log(`J${n}: guardado (${Object.keys(doc.jugadores).length} jugadores)`);
}

// Sin cuota de Firestore el MPR (experimental) no puede hacer nada: lo cuenta y termina sin marcar el workflow en rojo.
try { await main(); } catch (err) {
  if (!sinCuota(err)) throw err;
  log("cuota diaria de Firestore agotada; se reintenta en la próxima pasada");
}
