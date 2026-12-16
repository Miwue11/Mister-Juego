// Árbitro del juego: se ejecuta cada 10 minutos (arbitro.yml) con la cuenta de servicio de Firebase.
// Cierra el mercado a las 17:00, fija las alineaciones al empezar la jornada, puntúa, paga premios,
// cobra salarios, termina cesiones y cierra votaciones. Lee de Mister solo lo que ya copia la app
// de cláusulas (pool/actual y jornadas/{n}); no necesita la sesión de Mister.
import { initDb } from "./lib/firebase.mjs";
import { borrarLiga } from "./arbitro/borrar.mjs";
import { avisarEventos } from "./lib/avisos.mjs";
import { actualizarNotas } from "./notas.mjs";
import { jornadasVivas, pesosDe, usaNotas } from "../shared/reglas.js";
import { cesiones, ofertas, votaciones } from "./arbitro/acuerdos.mjs";
import { chequeoSaldo, fijarAlineaciones, puntuarJornadas, recordatorios } from "./arbitro/jornada.mjs";
import { iniciar } from "./arbitro/inicio.mjs";
import { comprobarContrato, jornadasEnCurso, load, log, now, tick, vistaLiga } from "./arbitro/base.mjs";
import { mercado, plantillas, publicarValores } from "./arbitro/mercado.mjs";
import { bajas } from "./arbitro/bajas.mjs";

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
  // Bajas pedidas desde la app, antes de nada (sus jugadores entran en el mercado de hoy).
  await bajas(db, s, ligaDoc).catch(e => console.error(`[${codigo}] ERROR en bajas:`, e.message));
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

// La config de cada liga, leída una sola vez por pasada (se usa para decidir qué liga atender y qué ligas usan notas).
async function configsDeLigas(db, ligas) {
  const lecturas = await Promise.all(ligas.map(l => db.doc(`ligas/${l.id}/juego/config`).get()));
  return Object.fromEntries(ligas.map((l, i) => [l.id, lecturas[i].data()]));
}

async function main() {
  const db = initDb();
  const ligas = (await db.collection("ligas").get()).docs;
  const configs = await configsDeLigas(db, ligas);
  let fallos = 0;
  for (const l of ligas) {
    const estado = configs[l.id]?.estado;
    if (estado === "borrar") { await borrarLiga(db, l.id).then(() => log(`Liga ${l.id} borrada a petición del admin`), e => console.error(`[${l.id}] borrar:`, e.message)); continue; }
    if (!["arrancar", "activa"].includes(estado)) continue;
    log(`— Liga ${l.id} (${l.data().nombre || ""})`);
    if (!(await arbitrarLiga(db, l).catch(e => { console.error(e); return false; }))) fallos++;
  }
  // Notas de cronistas y SofaScore: una vez por pasada, para todas las ligas que las usan.
  try {
    const usan = [];
    for (const l of ligas) {
      const c = configs[l.id];
      if (c?.estado === "activa" && usaNotas(pesosDe(c))) usan.push(l.id);
    }
    const n = (await db.doc("jornada/actual").get()).data()?.numero;
    // También las jornadas ya empezadas o acabadas hace menos de 5 días (adelantados, o la anterior cuando
    // «actual» salta a una jornada adelantada): los cronistas tardan en publicar.
    const cal = (await db.doc("jornada/calendario").get()).data()?.jornadas;
    const extra = jornadasVivas(cal, n || 0, Date.now(), undefined, 5 * 864e5).filter(j => j.inicio <= Date.now()).map(j => j.numero);
    if (usan.length && n) log(`Notas: ${await actualizarNotas(db, [...new Set([n - 1, n, ...extra])].filter(x => x > 0))} partidos leídos (ligas: ${usan.join(", ")})`);
  } catch (e) { console.warn("Notas:", e.message); }
  log(`Ligas revisadas: ${ligas.length}`);
  if (fallos) process.exitCode = 1;
  await guardia(db);
  process.exit(process.exitCode ?? 0);
}

// Atiende una liga avisada: la borra, la arranca o hace sus bajas, plantillas aleatorias y avisos.
async function atenderLiga(db, codigo) {
  const l = await db.doc("ligas/" + codigo).get();
  if (!l.exists) return;
  const v = vistaLiga(db, codigo);
  const estado = (await v.doc("juego/config").get()).data()?.estado;
  tick();
  if (estado === "borrar") { await borrarLiga(db, codigo); log(`Liga ${codigo} borrada a petición del admin`); return; }
  if (estado === "arrancar") { await arbitrarLiga(db, l); return; }
  if (estado !== "activa") return;
  const s = await load(v);
  s.miembros = Object.keys(l.data().miembros || {});
  s.codigo = codigo;
  await bajas(v, s, l);
  await plantillas(v, s);
  await avisarEventos(v, l.data(), codigo);
}

// Escuchas en tiempo real de cada liga: llaman a avisa(codigo) cuando hay algo que atender. Devuelve cómo pararlas.
function escucharLigas(db, avisa) {
  const offs = [];
  const vistas = new Set();
  const fallo = e => console.error("guardia (escucha):", e.message);
  offs.push(db.collection("ligas").onSnapshot(q => {
    for (const l of q.docs) {
      if (vistas.has(l.id)) continue;
      vistas.add(l.id);
      const v = vistaLiga(db, l.id);
      offs.push(v.collection("juegoEquipos").where("pideAleatorio", "==", true).onSnapshot(r => { if (!r.empty) avisa(l.id); }, fallo));
      offs.push(v.collection("juegoBajas").onSnapshot(r => { if (!r.empty) avisa(l.id); }, fallo));
      offs.push(v.doc("juego/config").onSnapshot(d => { if (["arrancar", "borrar"].includes(d.data()?.estado)) avisa(l.id); }, fallo));
    }
  }, fallo));
  return () => offs.forEach(off => off());
}

// Guardia: GitHub lanza el árbitro cada 10-20 min, así que entre pasada y pasada se queda vigilando
// las plantillas aleatorias pedidas (y las ligas recién arrancadas) y las atiende en segundos en vez de hacer esperar al jugador.
// GUARDIA_MIN minutos (0 la desactiva).
async function guardia(db) {
  const ms = Number(process.env.GUARDIA_MIN ?? 0) * 60e3;
  if (!ms) return;
  // Escuchas en tiempo real en vez de preguntar cada 30 s: Firestore solo cobra una lectura al
  // empezar y otra por cada cambio. (Preguntar cada 30 s a cada liga agotó la cuota diaria gratis.)
  const pendientes = new Set();
  let ocupado = false;
  const procesar = async () => {
    if (ocupado) return;
    ocupado = true;
    try {
      while (pendientes.size) {
        const codigo = [...pendientes][0];
        pendientes.delete(codigo);
        try { await atenderLiga(db, codigo); } catch (e) { console.error(`[${codigo}] guardia:`, e.message); }
      }
    } finally { ocupado = false; }
  };
  const parar = escucharLigas(db, codigo => { pendientes.add(codigo); procesar(); });
  await new Promise(r => setTimeout(r, ms));
  parar();
  while (ocupado) await new Promise(r => setTimeout(r, 1000));
}

main();
