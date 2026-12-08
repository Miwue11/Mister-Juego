// Diagnóstico de solo lectura: lo que FutbolFantasy da hoy de unos jugadores (por nombre) en una jornada,
// frente a lo guardado en notas/j{n}. Sirve para ver si falta la nota en origen o se perdió al emparejar.
// Uso: node diag/notas-ff.mjs <jornada|actual> <nombre1,nombre2,…>
import { initDb } from "../lib/firebase.mjs";
import { asDeMister } from "../notas/emparejar.mjs";
import { puntosEventos } from "../../shared/reglas.js";
import { CALENDARIO, bajar, jugadoresDePartido, norm, partidosDeJornada } from "../notas/futbolfantasy.mjs";

const db = initDb();
const n = +process.argv[2] || (await db.doc("jornada/actual").get()).data()?.numero;
const arg = String(process.argv[3] || "");
// «partido=<id de FutbolFantasy>» enseña todos los jugadores de ese partido; si no, solo los nombres dados.
const soloPartido = (arg.match(/^partido=(\d+|todos)$/) || [])[1];
const buscar = soloPartido ? [] : arg.split(",").map(norm).filter(Boolean);
const guardado = (await db.doc("notas/j" + n).get()).data() || {};
const mj = (await db.doc("jornadas/" + n).get()).data() || {};
const deMister = Object.values(mj.partidos || []).flatMap(m => Object.values(m.jugadores || {}).flat());
const calendario = await bajar(CALENDARIO);
for (const p of partidosDeJornada(calendario, n)) {
  if (soloPartido && soloPartido !== "todos" && p.id !== soloPartido) continue;
  const html = await bajar(p.url);
  const ff = jugadoresDePartido(html);
  if (buscar.length || soloPartido) {
    // Todas las columnas de puntos que ofrece la página (nombre de juego y valor del primer jugador buscado).
    const juegos = [...new Set([...html.matchAll(/data-juego="([^"]+)"/g)].map(m => m[1]))];
    if (juegos.length) console.log(`JUEGOS partido ${p.id}: ${juegos.join(", ")}`);
    for (const trozo of html.split('<a class="juggador ').slice(1).filter(t => buscar.some(q => norm((t.match(/jugadores\/([^/"]+)/) || [])[1]?.replace(/-/g, " ") || "").includes(q))))
      { const c = trozo.replace(/data-src="[^"]*"/g, "").replace(/\s+/g, " "); console.log(`HTML ${c.slice(0, 1800)}`); console.log(`PICAS ${[...c.matchAll(/[^<>]{0,80}pica[^<>]{0,80}/gi)].map(m => m[0]).join(" || ")}`); }
      console.log(`BLOQUE ${(trozo.match(/jugadores\/([^/"]+)/) || [])[1]} ${[...trozo.matchAll(/data-juego="([^"]+)" class="racha-box[^"]*">\s*([^<]*?)\s*<\/span>/g)].map(m => m[1] + "=" + m[2]).join(" ")}`);
  }
  if (soloPartido) for (const f of ff) {
    const mj2 = deMister.find(j => norm(j.nombre) === norm(f.nombre) || norm(j.nombre) === norm(f.corto));
    console.log(`TODOS ${JSON.stringify({ n: f.nombre, ff: f.notas, pts: mj2?.pts ?? null, ev: (mj2?.eventos || []).map(e => e.c), pos: mj2?.pos ?? null })}`);
  }
  for (const f of ff.filter(f => buscar.some(q => norm(f.nombre).includes(q) || norm(f.slug.replace(/-/g, " ")).includes(q)))) {
    const m = deMister.filter(j => norm(j.nombre).split(" ").some(w => w.length > 2 && norm(f.nombre).split(" ").includes(w)));
    console.log(`FF partido ${p.id} (terminado ${p.terminado}) ${f.nombre} [${f.slug}] notas FF ${JSON.stringify(f.notas)}`);
    for (const j of m) console.log(`   AS con eventos (${puntosEventos(j.eventos, j.pos)}): ${asDeMister(f.notas, puntosEventos(j.eventos, j.pos)).as}`);
    for (const j of m) console.log(`   Mister: ${j.nombre} (${j.id}) pts ${j.pts} · guardado ${JSON.stringify(guardado.jugadores?.[j.id] || null)}`);
  }
  await new Promise(r => setTimeout(r, 800));
}
process.exit(0);
