// Árbitro del juego: se ejecuta cada 10 minutos (arbitro.yml) con la cuenta de servicio de Firebase.
// Cierra el mercado a las 17:00, fija las alineaciones al empezar la jornada, puntúa, paga premios,
// cobra salarios, termina cesiones y cierra votaciones. Lee de Mister solo lo que ya copia la app
// de cláusulas (pool/actual y jornadas/{n}); no necesita la sesión de Mister.
import { initDb } from "./lib/firebase.mjs";
import { avisarEventos } from "./lib/avisos.mjs";
import { actualizarNotas } from "./notas.mjs";
import { jornadasVivas, pesosDe, usaNotas } from "../shared/reglas.js";
import { cesiones, ofertas, votaciones } from "./arbitro/acuerdos.mjs";
import { chequeoSaldo, fijarAlineaciones, puntuarJornadas, recordatorios } from "./arbitro/jornada.mjs";
import { iniciar } from "./arbitro/inicio.mjs";
import { comprobarContrato, jornadasEnCurso, load, log, now, tick, vistaLiga } from "./arbitro/base.mjs";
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
  // Resumen sin nombres (los registros de Actions son públicos): cómo han empezado los equipos.
  {
    const eqs = Object.values(s.equipos || {});
    const n = k => eqs.filter(e => e.inicio === k).length;
    const sinJug = Object.keys(s.equipos || {}).filter(m => !Object.values(s.fichajes || {}).some(f => f.dueno === m)).length;
    log(`Equipos: ${eqs.length}/${s.miembros.length} (aleatorio ${n("aleatorio")}, vacío ${n("vacio")}, pendientes ${eqs.filter(e => e.pideAleatorio).length}, sin jugadores ${sinJug})`);
    const ocup = new Set([...Object.keys(s.fichajes || {}), ...(s.mercado?.items || []).map(i => String(i.id))]);
    const libres = [1, 2, 3, 4].map(pos => s.pool.filter(p => +p.pos === pos && !ocup.has(String(p.id)) && p.v >= 3e5 && p.v <= 4e6).length);
    log(`Fichajes ${Object.keys(s.fichajes || {}).length}, mercado ${(s.mercado?.items || []).length}, libres baratos PT/DF/MC/DL ${libres.join("/")}, saldo inicial ${s.config?.saldoInicial ?? "def"}`);
    const pt = s.pool.filter(p => +p.pos === 1 && !ocup.has(String(p.id)));
    log(`Porteros libres: titulares (1–10 M) ${pt.filter(p => p.v > 1e6 && p.v < 1e7).length}, suplentes (≤200.000) ${pt.filter(p => p.v <= 2e5).length}`);
  }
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
    const extra = jornadasVivas(cal, n || 0, Date.now()).filter(j => j.inicio <= Date.now()).map(j => j.numero);
    if (usan.length && n) log(`Notas: ${await actualizarNotas(db, [...new Set([n - 1, n, ...extra])].filter(x => x > 0))} partidos leídos (ligas: ${usan.join(", ")})`);
  } catch (e) { console.warn("Notas:", e.message); }
  log(`Ligas revisadas: ${ligas.length}`);
  if (fallos) process.exitCode = 1;
  await guardia(db);
}

// Guardia: GitHub lanza el árbitro cada 10-20 min, así que entre pasada y pasada se queda vigilando
// las plantillas aleatorias pedidas (y las ligas recién arrancadas) y las atiende en segundos en vez de hacer esperar al jugador.
// GUARDIA_MIN minutos (0 la desactiva); comprueba cada 30 s con una consulta por liga.
async function guardia(db) {
  const fin = Date.now() + (Number(process.env.GUARDIA_MIN ?? 0) * 60e3);
  let ligas = (await db.collection("ligas").get()).docs;
  let vuelta = 0;
  while (Date.now() < fin) {
    await new Promise(r => setTimeout(r, 30e3));
    vuelta++;
    // Cada 2 min: ligas nuevas (creadas durante la guardia) y ligas que alguien acaba de arrancar.
    if (vuelta % 4 === 0) ligas = (await db.collection("ligas").get()).docs;
    for (const l of ligas) {
      try {
        const v = vistaLiga(db, l.id);
        // Liga recién arrancada desde el móvil (se mira cada 2 min): se abre sin esperar a la siguiente pasada.
        if (vuelta % 4 === 0 && (await v.doc("juego/config").get()).data()?.estado === "arrancar") { tick(); await arbitrarLiga(db, l); continue; }
        const pide = await v.collection("juegoEquipos").where("pideAleatorio", "==", true).limit(1).get();
        if (pide.empty) continue;
        if ((await v.doc("juego/config").get()).data()?.estado !== "activa") continue;
        tick();
        const s = await load(v);
        s.miembros = Object.keys(l.data().miembros || {});
        s.codigo = l.id;
        await plantillas(v, s);
        await avisarEventos(v, l.data(), l.id);
      } catch (e) { console.error(`[${l.id}] guardia:`, e.message); }
    }
  }
}

main();
