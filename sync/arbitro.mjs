// Árbitro del juego: se ejecuta cada 10 minutos (arbitro.yml) con la cuenta de servicio de Firebase.
// Cierra el mercado a las 17:00, fija las alineaciones al empezar la jornada, puntúa, paga premios,
// cobra salarios, termina cesiones y cierra votaciones. Lee de Mister solo lo que ya copia la app
// de cláusulas (pool/actual y jornadas/{n}); no necesita la sesión de Mister.
import { initDb } from "./lib/firebase.mjs";
import { avisarEventos } from "./lib/avisos.mjs";
import { actualizarNotas } from "./notas.mjs";
import { jornadasAdelantadas, pesosDe, usaNotas } from "../shared/reglas.js";
import { cesiones, ofertas, votaciones } from "./arbitro/acuerdos.mjs";
import { chequeoSaldo, fijarAlineaciones, puntuarJornadas, recordatorios } from "./arbitro/jornada.mjs";
import { iniciar } from "./arbitro/inicio.mjs";
import { comprobarContrato, jornadasEnCurso, load, log, now, vistaLiga } from "./arbitro/base.mjs";
import { mercado, plantillas, publicarValores } from "./arbitro/mercado.mjs";

// La jornada actual y las que empiezan antes con partidos adelantados (con su once fijo desde entonces).
const cadaJornada = fn => async (db, s) => { for (const j of jornadasEnCurso(s)) await fn(db, s, j); };

async function arbitrarLiga(db0, ligaDoc) {
  const codigo = ligaDoc.id;
  const liga = ligaDoc.data();
  const db = vistaLiga(db0, codigo);
  const s = await load(db);
  comprobarContrato(s);
  s.miembros = Object.keys(liga.miembros || {});
  s.codigo = codigo;
  if (!(await iniciar(db, s))) return true;
  const pasos = [["valores", publicarValores], ["plantillas", plantillas], ["mercado", mercado], ["valores", publicarValores], ["cesiones", cesiones], ["saldo", cadaJornada(chequeoSaldo)], ["recordatorios", cadaJornada(recordatorios)], ["alineaciones", cadaJornada(fijarAlineaciones)], ["puntos", puntuarJornadas], ["votaciones", votaciones], ["ofertas", ofertas], ["avisos", d => avisarEventos(d, liga, codigo)]];
  let ok = true;
  for (const [nombre, fn] of pasos) {
    try { await fn(db, s); } catch (e) { ok = false; console.error(`[${codigo}] ERROR en ${nombre}:`, e.message); }
  }
  await db.doc("juego/arbitro").set({ ultimaRevision: now, ok, miembros: s.miembros.length });
  return ok;
}

async function main() {
  const db = initDb();
  const ligas = (await db.collection("ligas").get()).docs;
  let fallos = 0;
  for (const l of ligas) {
    const estado = (await db.doc(`ligas/${l.id}/juego/config`).get()).data()?.estado;
    if (!["arrancar", "activa"].includes(estado)) continue;
    log(`— Liga ${l.id} (${l.data().nombre || ""})`);
    if (!(await arbitrarLiga(db, l).catch(e => { console.error(e); return false; }))) fallos++;
  }
  // Notas de cronistas y SofaScore: una vez por pasada, para todas las ligas que las usan.
  try {
    const usan = [];
    for (const l of ligas) {
      const c = (await db.doc(`ligas/${l.id}/juego/config`).get()).data();
      if (c?.estado === "activa" && usaNotas(pesosDe(c))) usan.push(l.id);
    }
    const n = (await db.doc("jornada/actual").get()).data()?.numero;
    // También las jornadas con partidos adelantados ya empezados (puntúan antes de que les toque).
    const cal = (await db.doc("jornada/calendario").get()).data()?.jornadas;
    const extra = jornadasAdelantadas(cal, n || 0, Date.now()).filter(j => j.inicio <= Date.now()).map(j => j.numero);
    if (usan.length && n) log(`Notas: ${await actualizarNotas(db, [...new Set([n - 1, n, ...extra])].filter(x => x > 0))} partidos leídos (ligas: ${usan.join(", ")})`);
  } catch (e) { console.warn("Notas:", e.message); }
  log(`Ligas revisadas: ${ligas.length}`);
  if (fallos) process.exitCode = 1;
}

main();
