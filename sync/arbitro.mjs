// Árbitro del juego: se ejecuta cada 10 minutos (arbitro.yml) con la cuenta de servicio de Firebase.
// Cierra el mercado a las 17:00, fija las alineaciones al empezar la jornada, puntúa, paga premios,
// cobra salarios, termina cesiones y cierra votaciones. Lee de Mister solo lo que ya copia la app
// de cláusulas (pool/actual y jornadas/{n}); no necesita la sesión de Mister.
import { initDb } from "./lib/firebase.mjs";
import { borrarLiga } from "./arbitro/borrar.mjs";
import { avisarEventos } from "./lib/avisos.mjs";
import { actualizarNotas } from "./notas.mjs";
import { jornadasClausulas, jornadasVivas, pesosDe, usaNotas, ventanaClausulas } from "../shared/reglas.js";
import { cesiones, ofertas, votaciones } from "./arbitro/acuerdos.mjs";
import { chequeoSaldo, fijarAlineaciones, publicarTemporada, puntuarJornadas, recordatorios } from "./arbitro/jornada.mjs";
import { iniciar } from "./arbitro/inicio.mjs";
import { comprobarContrato, jornadasEnCurso, load, log, now, tick, vistaLiga } from "./arbitro/base.mjs";
import { mercado, plantillas, publicarValores } from "./arbitro/mercado.mjs";
import { bajas } from "./arbitro/bajas.mjs";
import { horasDePartidos, tocaPasada } from "./arbitro/ritmo.mjs";
import { copiarAmigos, escucharAmigos } from "./arbitro/amigos.mjs";
import { cierreOnce } from "./arbitro/jornada/cierreOnce.mjs";
import { resumenErrores } from "./arbitro/errores.mjs";
import { aliasLiga, taparNombres } from "./lib/registro.mjs";

// La jornada actual y las que empiezan antes con partidos adelantados (con su once fijo desde entonces).
const cadaJornada = fn => async (db, s) => { for (const j of jornadasEnCurso(s)) await fn(db, s, j); };

// estado: lo leído de juego/config y juego/arbitro al empezar la pasada (ver estadosDeLigas).
async function arbitrarLiga(db0, ligaDoc, estado) {
  const codigo = ligaDoc.id;
  const liga = ligaDoc.data();
  const db = vistaLiga(db0, codigo);
  const s = await load(db);
  comprobarContrato(s);
  s.miembros = Object.keys(liga.miembros || {});
  s.codigo = codigo;
  s.temporadaLista = !!estado?.temporadaLista;
  if (!(await iniciar(db, s))) return true;
  // Bajas pedidas desde la app, antes de nada (sus jugadores entran en el mercado de hoy).
  await bajas(db, s, ligaDoc).catch(e => console.error(`[${aliasLiga(codigo)}] ERROR en bajas:`, e.message));
  // Resumen sin nombres (los registros de Actions son públicos): cómo han empezado los equipos.
  {
    const eqs = Object.values(s.equipos || {});
    const n = k => eqs.filter(e => e.inicio === k).length;
    const sinJug = Object.keys(s.equipos || {}).filter(m => !Object.values(s.fichajes || {}).some(f => f.dueno === m)).length;
    log(`Equipos: ${eqs.length}/${s.miembros.length} (aleatorio ${n("aleatorio")}, vacío ${n("vacio")}, pendientes ${eqs.filter(e => e.pideAleatorio).length}, sin jugadores ${sinJug})`);
    const ocup = new Set([...Object.keys(s.fichajes || {}), ...(s.mercado?.items || []).map(i => String(i.id))]);
    const libres = [1, 2, 3, 4].map(pos => s.pool.filter(p => +p.pos === pos && !ocup.has(String(p.id)) && p.v >= 3e5 && p.v <= 4e6).length);
    log(`Fichajes ${Object.keys(s.fichajes || {}).length}, mercado ${(s.mercado?.items || []).length}, libres baratos PT/DF/MC/DL ${libres.join("/")}`);
    const pt = s.pool.filter(p => +p.pos === 1 && !ocup.has(String(p.id)));
    log(`Porteros libres: titulares (1–10 M) ${pt.filter(p => p.v > 1e6 && p.v < 1e7).length}, suplentes (≤200.000) ${pt.filter(p => p.v <= 2e5).length}`);
  }
  const pasos = [["valores", publicarValores], ["plantillas", plantillas], ["mercado", mercado], ["valores", publicarValores], ["cesiones", cesiones], ["saldo", cadaJornada(chequeoSaldo)], ["recordatorios", cadaJornada(recordatorios)], ["alineaciones", cadaJornada(fijarAlineaciones)], ["puntos", puntuarJornadas], ["temporada", publicarTemporada], ["votaciones", votaciones], ["ofertas", ofertas], ["avisos", d => avisarEventos(d, liga, codigo)]];
  let ok = true;
  for (const [nombre, fn] of pasos) {
    try { await fn(db, s); } catch (e) { ok = false; console.error(`[${aliasLiga(codigo)}] ERROR en ${nombre}:`, e.message); }
  }
  // cierreOnce: hasta cuándo las reglas dejan cambiar el once (ver firestore.rules, onceAbierto).
  // cierreClausulas: la ventana de las 24 h antes de la jornada en la que no se puede clausular (clausulasAbiertas).
  await db.doc("juego/arbitro").set({ ultimaRevision: now, ok, miembros: s.miembros.length, cierreOnce: cierreOnce(s), cierreClausulas: ventanaClausulas(jornadasClausulas(s.actual, s.calendario?.jornadas), now), temporadaLista: !!s.temporadaLista });
  return ok;
}

// La config y la última revisión de cada liga, leídas una sola vez por pasada.
async function estadosDeLigas(db, ligas) {
  const leer = l => Promise.all([db.doc(`ligas/${l.id}/juego/config`).get(), db.doc(`ligas/${l.id}/juego/arbitro`).get()]);
  const lecturas = await Promise.all(ligas.map(leer));
  return Object.fromEntries(ligas.map((l, i) => [l.id, { config: lecturas[i][0].data(), ultima: ultimaBuena(lecturas[i][1].data()), temporadaLista: !!lecturas[i][1].data()?.temporadaLista }]));
}

// Hora de la última revisión correcta (0 si no la hay o falló: así se reintenta en la pasada siguiente).
const ultimaBuena = d => d?.ok === false ? 0 : d?.ultimaRevision || 0;

// Ligas «activas» que no toca revisar ahora (ver arbitro/ritmo.mjs): se saltan para ahorrar lecturas.
const puedeEsperar = (estado, horas) => estado.config?.estado === "activa" && !tocaPasada({ ahora: Date.now(), ultima: estado.ultima, horas });

// Notas de cronistas y SofaScore: una vez por pasada, para las ligas revisadas que las usan.
async function notasDeLigas(db, estados, revisadas, calendario) {
  const usan = revisadas.filter(id => estados[id].config?.estado === "activa" && usaNotas(pesosDe(estados[id].config)));
  const n = (await db.doc("jornada/actual").get()).data()?.numero;
  // También las jornadas ya empezadas o acabadas hace menos de 5 días (adelantados, o la anterior cuando
  // «actual» salta a una jornada adelantada): los cronistas tardan en publicar.
  const extra = jornadasVivas(calendario, n || 0, Date.now(), undefined, 5 * 864e5).filter(j => j.inicio <= Date.now()).map(j => j.numero);
  if (usan.length && n) log(`Notas: ${await actualizarNotas(db, [...new Set([n - 1, n, ...extra])].filter(x => x > 0))} partidos leídos (para ${usan.length} ligas)`);
}

// Alias de la liga en el registro y nombres que no deben salir en él.
function prepararRegistro(l) {
  aliasLiga(l.id);
  taparNombres(l.data().nombre, ...Object.keys(l.data().miembros || {}));
}

async function main() {
  const db = initDb();
  try { log(`Móviles de la app de cláusulas: ${(await copiarAmigos(db)).length}`); } catch (e) { console.error("amigos:", e.message); }
  const ligas = (await db.collection("ligas").get()).docs;
  ligas.forEach(prepararRegistro);
  const estados = await estadosDeLigas(db, ligas);
  const calendario = (await db.doc("jornada/calendario").get()).data()?.jornadas;
  const horas = horasDePartidos(calendario);
  let fallos = 0, esperan = 0;
  const revisadas = [];
  for (const l of ligas) {
    const estado = estados[l.id];
    if (estado.config?.estado === "borrar") { await borrarLiga(db, l.id).then(() => log(`Borrada la ${aliasLiga(l.id)} a petición del admin`), e => console.error(`[${aliasLiga(l.id)}] borrar:`, e.message)); continue; }
    if (!["arrancar", "activa"].includes(estado.config?.estado)) continue;
    if (puedeEsperar(estado, horas)) { esperan++; continue; }
    log(`— ${aliasLiga(l.id)}`);
    revisadas.push(l.id);
    if (!(await arbitrarLiga(db, l, estado).catch(e => { console.error(e); return false; }))) fallos++;
    const errores = await resumenErrores(db, l.id).catch(() => null);
    if (errores) log(`Errores en los móviles (24 h): ${errores}`);
  }
  try { if (revisadas.length) await notasDeLigas(db, estados, revisadas, calendario); } catch (e) { console.warn("Notas:", e.message); }
  log(`Ligas revisadas: ${revisadas.length} de ${ligas.length} (${esperan} esperan a la próxima pasada fría)`);
  if (fallos) process.exitCode = 1;
  await guardia(db);
  process.exit(process.exitCode ?? 0);
}

// Atiende una liga avisada: la borra, la arranca o hace sus bajas, plantillas aleatorias y avisos.
async function atenderLiga(db, codigo) {
  const l = await db.doc("ligas/" + codigo).get();
  if (!l.exists) return;
  prepararRegistro(l);
  const v = vistaLiga(db, codigo);
  const estado = (await v.doc("juego/config").get()).data()?.estado;
  tick();
  if (estado === "borrar") { await borrarLiga(db, codigo); log(`Borrada la ${aliasLiga(codigo)} a petición del admin`); return; }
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
        try { await atenderLiga(db, codigo); } catch (e) { console.error(`[${aliasLiga(codigo)}] guardia:`, e.message); }
      }
    } finally { ocupado = false; }
  };
  const parar = escucharLigas(db, codigo => { pendientes.add(codigo); procesar(); });
  const pararAmigos = escucharAmigos(db, e => console.error("guardia (amigos):", e.message));
  await new Promise(r => setTimeout(r, ms));
  parar();
  pararAmigos();
  while (ocupado) await new Promise(r => setTimeout(r, 1000));
}

main();
