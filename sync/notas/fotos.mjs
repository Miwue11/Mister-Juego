// Fotos de los jugadores: se emparejan con los de Mister y se guardan en fotos/actual ({ idMister: url }).
import { puntosEventos } from "../../shared/reglas.js";
import { CALENDARIO, bajar, jugadoresDePartido, partidosDeJornada } from "./futbolfantasy.mjs";
import { emparejar, partidoDeMister } from "./emparejar.mjs";

const log = (...a) => console.log("[notas]", ...a);

// Emparejar a todos los convocados (tengan nota o no).
export function fotosDe(ff, misterJug) {
  const mejor = partidoDeMister(ff, misterJug);
  return mejor ? emparejar(ff.filter(f => f.foto), mejor.jugadores, f => f.foto) : {};
}

export async function guardarFotos(db, nuevas) {
  if (!Object.keys(nuevas).length) return 0;
  const ref = db.doc("fotos/actual");
  const prev = (await ref.get()).data()?.jugadores || {};
  await ref.set({ jugadores: { ...prev, ...nuevas }, actualizado: Date.now() });
  return Object.keys(nuevas).length;
}

// Solo fotos, para jornadas ya pasadas (rellenar de una vez). Devuelve cuántas fotos ha guardado.
export async function actualizarFotos(db, numeros) {
  const calendario = await bajar(CALENDARIO);
  const nuevas = {};
  for (const n of numeros) {
    const mj = (await db.doc("jornadas/" + n).get()).data();
    if (!mj?.partidos?.length) continue;
    const misterJug = jugadoresDeMister(mj);
    for (const p of partidosDeJornada(calendario, n).filter(p => p.terminado)) {
      try { Object.assign(nuevas, fotosDe(jugadoresDePartido(await bajar(p.url)), misterJug)); } catch (e) { log(`fotos ${p.id}: ${e.message}`); }
      await new Promise(r => setTimeout(r, 600));
    }
    log(`J${n}: ${Object.keys(nuevas).length} fotos acumuladas`);
  }
  return guardarFotos(db, nuevas);
}

// Jugadores de cada partido de Mister de la jornada: [{ id, cerrada, jugadores: [{ id, nombre, ev }] }] (ev = puntos de sus eventos;
// cerrada = Mister avisa de que las cuatro fuentes ya han puntuado el partido).
export const jugadoresDeMister = mj => mj.partidos.map(m => ({ id: m.id, cerrada: !!mj.cerradas?.[m.id], jugadores: Object.values(m.jugadores || {}).flat().map(j => ({ id: String(j.id), nombre: j.nombre || "", ev: puntosEventos(j.eventos, j.pos) })) }));
