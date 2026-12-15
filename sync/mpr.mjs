// MPR (Mister Performance Rating), bloque defensivo: método de cálculo independiente y experimental.
// Lee de ESPN los partidos de la jornada actual de Mister, calcula la nota defensiva (sync/mpr/) y la guarda en mpr/j{n}.
// No lee ni escribe notas/, ni toca puntos, mezclas o ligas: la app solo la enseña aparte. Si ESPN falla, no pasa nada más.
import { initDb } from "./lib/firebase.mjs";
import { jugadoresDeMister } from "./notas/fotos.mjs";
import { cargarConfig } from "./mpr/config/cargar.mjs";
import { notasDefensivas } from "./mpr/defensa/index.mjs";
import { entradasDePartido } from "./mpr/proveedores/espn/entradas.mjs";
import { partidosDelDia, resumenDePartido } from "./mpr/integracion/espn.mjs";
import { fechasDeJornada, tocaLeer } from "./mpr/integracion/ventana.mjs";
import { emparejarJugadores, partidoMisterDe } from "./mpr/integracion/pareja.mjs";
import { fusionar, registroDe } from "./mpr/integracion/registro.mjs";

const log = (...a) => console.log("[mpr]", ...a);

// Lee un partido de ESPN y devuelve { nuevos: { idMister: registro }, resumen } o null si no se puede emparejar.
async function leerPartido(evento, misterJug, cfg) {
  const summary = await resumenDePartido(evento.id);
  const entradas = entradasDePartido(summary, { partidoTerminado: evento.estado === "post", xg: cfg.xg });
  const partido = partidoMisterDe([...new Set(entradas.map(e => e.jugador))], misterJug);
  if (!partido) { log(`partido ${evento.id}: no encuentro su partido en Mister`); return null; }
  const porNombre = Object.fromEntries(notasDefensivas(entradas, cfg.defensa).map(n => [n.jugador, registroDe(n)]));
  const { porId, sinPareja } = emparejarJugadores(porNombre, partido);
  return { nuevos: porId, resumen: { mister: partido.id, estado: evento.estado, emparejados: Object.keys(porId).length, sinPareja } };
}

async function main() {
  const db = initDb(), cfg = cargarConfig(), ahora = Date.now();
  // MPR_JORNADA lee esa jornada (aunque ya no sea la actual) y MPR_SIN_VENTANA salta el filtro de tiempo: para probar a mano.
  const n = +process.env.MPR_JORNADA || (await db.doc("jornada/actual").get()).data()?.numero;
  const sinVentana = process.env.MPR_SIN_VENTANA === "1";
  const mj = n ? (await db.doc("jornadas/" + n).get()).data() : null;
  if (!mj?.partidos?.length) return log("sin jornada actual");
  const eventos = (await Promise.all(fechasDeJornada(mj.partidos, ahora).map(partidosDelDia))).flat();
  const pendientes = eventos.filter(e => sinVentana ? e.estado !== "pre" : tocaLeer(e, ahora));
  if (!pendientes.length) return log(`J${n}: ningún partido en juego ni reciente`);
  const ref = db.doc("mpr/j" + n);
  const doc = (await ref.get()).data() || { numero: n, partidos: {}, jugadores: {} };
  const misterJug = jugadoresDeMister(mj);
  let cambio = false;
  for (const e of pendientes) {
    try {
      const r = await leerPartido(e, misterJug, cfg);
      if (!r) continue;
      const f = fusionar(doc.jugadores, r.nuevos);
      doc.jugadores = f.jugadores;
      cambio ||= f.cambio || JSON.stringify(doc.partidos[e.id]) !== JSON.stringify(r.resumen);
      doc.partidos[e.id] = r.resumen;
      log(`J${n} partido ${e.id}: ${r.resumen.emparejados} emparejados, ${r.resumen.sinPareja} sin pareja (${e.estado})`);
    } catch (err) { log(`partido ${e.id}: ${err.message}`); }
  }
  if (!cambio) return log("sin cambios");
  await ref.set({ ...doc, version: cfg.defensa.version, actualizado: ahora });
  log(`J${n}: guardado (${Object.keys(doc.jugadores).length} jugadores)`);
}

await main();
