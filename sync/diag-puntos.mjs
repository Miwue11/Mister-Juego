// Diagnóstico de solo lectura de los puntos de la jornada actual en una liga: datos de Mister, notas y
// puntos con la fórmula de la liga, de unos pocos jugadores de cada partido empezado (sin nombres de miembros).
import { initDb } from "./lib/firebase.mjs";
import { aplicarMezcla, mapaPuntos, pesosDe } from "../shared/reglas.js";

const codigo = String(process.argv[2] || "").toUpperCase();
const db = initDb();
const act = (await db.doc("jornada/actual").get()).data() || {};
const config = (await db.doc(`ligas/${codigo}/juego/config`).get()).data() || {};
const notas = (await db.doc("notas/j" + act.numero).get()).data() || {};
const pesos = pesosDe(config);
const vivo = aplicarMezcla(mapaPuntos(act.partidos), notas.jugadores || {}, pesos);
console.log(`J${act.numero} · actualizado hace ${Math.round((Date.now() - act.actualizado) / 6e4)} min · pesos ${JSON.stringify(pesos)}`);
const jj = (await db.doc(`ligas/${codigo}/juegoJornadas/${act.numero}`).get()).data();
const equipos = (await db.collection(`ligas/${codigo}/juegoEquipos`).get()).docs.map(d => d.data());
console.log(`juegoJornada: ${jj ? `existe · cerrada ${jj.cerrada} · alineaciones ${Object.keys(jj.alineaciones || {}).length} · fijas ${Object.keys(jj.fijas || {}).length} · puntos ${Object.keys(jj.puntos || {}).length} · inicio hace ${Math.round((Date.now() - (jj.inicio || 0)) / 36e5)} h` : "no existe"} · equipos con inicio ${equipos.filter(e => e.inicio).length}/${equipos.length} · desde ${config.desdeJornada}`);
const cal = (await db.doc("jornada/calendario").get()).data()?.jornadas || {};
for (const [k, c] of Object.entries(cal)) { const ps = c?.partidos || []; if (+k >= 14 && +k <= 24) console.log(`cal J${k}: ${ps.length} partidos · jugados ${ps.filter(p => p.estado === "played").length} · primero ${new Date(Math.min(...ps.map(p => p.ts || Infinity))).toISOString?.() ?? "-"}`); }
console.log(`liga creada ${config.creada ? new Date(config.creada).toISOString() : "-"}`);
console.log(`notas: ${Object.keys(notas.jugadores || {}).length} jugadores · partidos ${JSON.stringify(Object.values(notas.partidos || {}).map(p => [p.terminado, p.completo, p.mister]))}`);
for (const m of act.partidos || []) {
  if (m.estado === "fixture") continue;
  console.log(`Partido ${m.id} ${m.estado} ${m.minuto ?? ""} fuente ${m.fuenteDirecto || "-"}`);
  for (const p of Object.values(m.jugadores || {}).flat().slice(0, 10))
    console.log(`  ${p.nombre}: pts ${p.pts} mister ${p.ptsMister} nota ${p.nota} jugado ${p.jugado} vivo ${p.vivo} fuente ${p.fuente} · notas ${JSON.stringify(notas.jugadores?.[p.id] || null)} · liga ${JSON.stringify(vivo[p.id])}`);
}
process.exit(0);
