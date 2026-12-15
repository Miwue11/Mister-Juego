// Diagnóstico de solo lectura de los puntos de la jornada actual en una liga: datos de Mister, notas y
// puntos con la fórmula de la liga, de unos pocos jugadores de cada partido empezado (sin nombres de miembros).
import { initDb } from "./lib/firebase.mjs";
import { aplicarMezcla, jornadaAcabada, mapaPuntos, pesosDe, usaNotas } from "../shared/reglas.js";

const codigo = String(process.argv[2] || "").toUpperCase();
const db = initDb();
const act = (await db.doc("jornada/actual").get()).data() || {};
const config = (await db.doc(`ligas/${codigo}/juego/config`).get()).data() || {};
const notas = (await db.doc("notas/j" + act.numero).get()).data() || {};
const pesos = pesosDe(config);
const vivo = aplicarMezcla(mapaPuntos(act.partidos), notas.jugadores || {}, pesos);
console.log(`J${act.numero} · actualizado hace ${Math.round((Date.now() - act.actualizado) / 6e4)} min · pesos ${JSON.stringify(pesos)}`);
// Condiciones de cierre (premios): partidos por estado, cierre de Mister y notas de los cronistas.
{
  const ps = act.partidos || [], por = {};
  for (const p of ps) por[p.estado] = (por[p.estado] || 0) + 1;
  const ultimo = Math.max(0, ...ps.filter(p => p.estado === "played").map(p => p.ts || 0));
  const np = Object.values(notas.partidos || {});
  console.log(`cierre: partidos ${JSON.stringify(por)} · acabada ${jornadaAcabada(ps)} · mister estado ${act.estado} cerrada ${!!act.cerrada} premios ${!!act.premios} · conNotas ${usaNotas(pesos)} · notas completa ${!!notas.completa} (${np.filter(x => x.terminado).length} terminados, ${np.filter(x => x.completo).length} completos de ${np.length}) · último partido hace ${Math.round((Date.now() - ultimo) / 36e5)} h`);
}
const jj = (await db.doc(`ligas/${codigo}/juegoJornadas/${act.numero}`).get()).data();
const equipos = (await db.collection(`ligas/${codigo}/juegoEquipos`).get()).docs.map(d => d.data());
console.log(`juegoJornada: ${jj ? `existe · cerrada ${jj.cerrada} · alineaciones ${Object.keys(jj.alineaciones || {}).length} · fijas ${Object.keys(jj.fijas || {}).length} · puntos ${Object.keys(jj.puntos || {}).length} · inicio hace ${Math.round((Date.now() - (jj.inicio || 0)) / 36e5)} h` : "no existe"} · equipos con inicio ${equipos.filter(e => e.inicio).length}/${equipos.length} · desde ${config.desdeJornada}`);
console.log(`notas: ${Object.keys(notas.jugadores || {}).length} jugadores · partidos ${JSON.stringify(Object.values(notas.partidos || {}).map(p => [p.terminado, p.completo, p.mister]))}`);
for (const m of act.partidos || []) {
  if (m.estado === "fixture") continue;
  console.log(`Partido ${m.id} ${m.estado} ${m.minuto ?? ""} fuente ${m.fuenteDirecto || "-"}`);
  for (const p of Object.values(m.jugadores || {}).flat().slice(0, 10))
    console.log(`  ${p.nombre}: pts ${p.pts} mister ${p.ptsMister} nota ${p.nota} jugado ${p.jugado} vivo ${p.vivo} fuente ${p.fuente} · notas ${JSON.stringify(notas.jugadores?.[p.id] || null)} · liga ${JSON.stringify(vivo[p.id])}`);
}
// Jugadores que han jugado y no tienen notas guardadas (o solo parte de ellas), por partido y con su equipo: ahí se ve si falla el emparejado o la publicación.
const buscar = String(process.argv[3] || "").toLowerCase();
// Nombres sueltos (separados por comas): sus notas guardadas y sus puntos con la fórmula, estén o no en la lista de arriba.
for (const q of buscar.split(",").map(x => x.trim()).filter(Boolean))
  for (const m of act.partidos || [])
    for (const p of Object.values(m.jugadores || {}).flat().filter(p => p.nombre.toLowerCase().includes(q)))
      console.log(`BUSCADO ${p.nombre} (${p.id}) partido ${m.id} ${m.estado} jugado ${p.jugado} pts ${p.pts} mister ${p.ptsMister} · notas ${JSON.stringify(notas.jugadores?.[p.id] || null)} · liga ${JSON.stringify(vivo[p.id])}`);
for (const m of act.partidos || []) {
  const todos = Object.values(m.jugadores || {}).flat().filter(p => p.jugado);
  const sin = todos.filter(p => !notas.jugadores?.[p.id]);
  const parcial = todos.filter(p => notas.jugadores?.[p.id] && ["marca", "as", "md", "sofascore"].some(k => notas.jugadores[p.id][k] == null));
  console.log(`Resumen ${m.id}: jugaron ${todos.length} · sin notas ${sin.length} · parciales ${parcial.length} · ${JSON.stringify(Object.entries(notas.partidos || {}).filter(([, q]) => String(q.mister) === String(m.id)).map(([k, q]) => ({ ff: k, terminado: q.terminado, completo: q.completo, jugadores: q.jugadores, leido: q.leido && Math.round((Date.now() - q.leido) / 6e4) + " min" })))}`);
  for (const p of [...sin, ...parcial]) console.log(`   ${sin.includes(p) ? "SIN" : "PARCIAL"} ${p.nombre} (${p.id}) pos ${p.pos} pts ${p.pts} ${buscar && p.nombre.toLowerCase().includes(buscar) ? "← buscado" : ""} ${JSON.stringify(notas.jugadores?.[p.id] || null)}`);
}
process.exit(0);
