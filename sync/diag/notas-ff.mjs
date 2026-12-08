// Diagnóstico de solo lectura: lo que FutbolFantasy da hoy de unos jugadores (por nombre) en una jornada,
// frente a lo guardado en notas/j{n}. Sirve para ver si falta la nota en origen o se perdió al emparejar.
// Uso: node diag/notas-ff.mjs <jornada|actual> <nombre1,nombre2,…>
import { initDb } from "../lib/firebase.mjs";
import { CALENDARIO, bajar, jugadoresDePartido, norm, partidosDeJornada } from "../notas/futbolfantasy.mjs";

const db = initDb();
const n = +process.argv[2] || (await db.doc("jornada/actual").get()).data()?.numero;
const buscar = String(process.argv[3] || "").split(",").map(norm).filter(Boolean);
const guardado = (await db.doc("notas/j" + n).get()).data() || {};
const mj = (await db.doc("jornadas/" + n).get()).data() || {};
const deMister = Object.values(mj.partidos || []).flatMap(m => Object.values(m.jugadores || {}).flat());
const calendario = await bajar(CALENDARIO);
for (const p of partidosDeJornada(calendario, n)) {
  const ff = jugadoresDePartido(await bajar(p.url));
  for (const f of ff.filter(f => buscar.some(q => norm(f.nombre).includes(q) || norm(f.slug.replace(/-/g, " ")).includes(q)))) {
    const m = deMister.filter(j => norm(j.nombre).split(" ").some(w => w.length > 2 && norm(f.nombre).split(" ").includes(w)));
    console.log(`FF partido ${p.id} (terminado ${p.terminado}) ${f.nombre} [${f.slug}] notas FF ${JSON.stringify(f.notas)}`);
    for (const j of m) console.log(`   Mister: ${j.nombre} (${j.id}) pts ${j.pts} · guardado ${JSON.stringify(guardado.jugadores?.[j.id] || null)}`);
  }
  await new Promise(r => setTimeout(r, 800));
}
process.exit(0);
