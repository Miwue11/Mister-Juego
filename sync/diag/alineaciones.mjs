// Diagnóstico (solo lectura): ¿las alineaciones fijadas al empezar la jornada respetan el once que eligió cada uno?
// No imprime nombres ni dinero: jugadores como J1, J2…
import { initDb } from "../lib/firebase.mjs";
const db = initDb();
for (const l of (await db.collection("ligas").get()).docs) {
  const cfg = (await db.doc(`ligas/${l.id}/juego/config`).get()).data() || {};
  if (cfg.estado !== "activa") continue;
  const eq = Object.fromEntries((await db.collection(`ligas/${l.id}/juegoEquipos`).get()).docs.map(d => [d.id, d.data()]));
  const fich = (await db.collection(`ligas/${l.id}/juegoFichajes`).limit(3).get()).docs.map(d => `${d.id}:${typeof d.data().id}`);
  console.log(`Liga ${l.id.slice(0, 2)}…: onceAuto=${cfg.onceAuto !== false} · ids de fichajes ${fich.join(" ")}`);
  const js = (await db.collection(`ligas/${l.id}/juegoJornadas`).get()).docs.sort((a, b) => +b.id - +a.id).slice(0, 3);
  for (const j of js) {
    const d = j.data();
    console.log(`  Jornada ${j.id}: creada ${d.creada ? new Date(d.creada).toISOString() : "-"} · cerrada ${!!d.cerrada}`);
    Object.keys(d.fijas || {}).forEach((m, i) => {
      const elegido = eq[m]?.alineacion?.titulares || [];
      const fija = d.fijas[m]?.titulares || [];
      const comunes = fija.filter(x => elegido.map(String).includes(String(x))).length;
      console.log(`    J${i + 1}: tipo elegido=${typeof elegido[0]} fijado=${typeof fija[0]} · elegidos ${elegido.length}, fijados ${fija.length}, en común ${comunes}`);
    });
  }
}
