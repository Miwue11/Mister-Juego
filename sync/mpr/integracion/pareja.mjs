// Emparejado de un partido de ESPN y sus jugadores con los de Mister (por nombre, con las reglas del emparejado ya existente):
// los dudosos (empate de parecido) se quedan sin emparejar y no reciben nota; nunca se adivina.
import { emparejar, partidoDeMister } from "../../notas/emparejar.mjs";
import { norm } from "../../notas/futbolfantasy.mjs";

const comoFF = (nombre, dato) => ({ nombre, corto: nombre, slug: norm(nombre).replace(/ /g, "-"), dato });

// El partido de Mister (de jugadoresDeMister) que más nombres comparte con el de ESPN, o null.
export const partidoMisterDe = (nombres, misterJug) => partidoDeMister(nombres.map(n => comoFF(n)), misterJug);

// { idMister: dato } con los jugadores de ESPN emparejados, y cuántos se quedaron sin pareja.
export function emparejarJugadores(porNombre, partidoMister) {
  const ff = Object.entries(porNombre).map(([nombre, dato]) => comoFF(nombre, dato));
  const porId = emparejar(ff, partidoMister.jugadores, f => f.dato);
  return { porId, sinPareja: ff.length - Object.keys(porId).length };
}
